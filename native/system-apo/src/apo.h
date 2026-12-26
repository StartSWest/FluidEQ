/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The object Windows creates inside audiodg.exe, once per attached output.
 *
 * Everything about this class is shaped by where it runs. audiodg.exe is a
 * protected process that feeds every speaker on the machine: an exception
 * that escapes takes the system's audio down, a lock taken on the wrong
 * thread is a dropout, and there is no user interface to report anything to.
 * So the COM surface is hand-written rather than inherited from the SDK's
 * base class — there is nothing here that this code does not own — and the
 * split across two translation units is along the line that matters: this
 * file is everything Windows asks before audio starts, `apo_process.cpp` is
 * everything it asks while audio is running.
 */
#ifndef FLUIDEQ_ENGINE_APO_H
#define FLUIDEQ_ENGINE_APO_H

#define WIN32_LEAN_AND_MEAN
#include <windows.h>

#include <audioenginebaseapo.h>
// Where `APOInitSystemEffects3` lives — the shape Windows 11 hands this
// object, and the one whose size tells it apart from the two older ones.
#include <audioengineextensionapo.h>
#include <audiomediatype.h>
#include <mmdeviceapi.h>

#include <atomic>
#include <cstdint>
#include <memory>
#include <vector>

#include "block_timing.h"
#include "silence_flush.h"
#include "fluideq_engine/config.h"
#include "log.h"
#include "watcher.h"

namespace fluideq_engine {

/**
 * `{B7E2C4D1-5A8F-4C3E-9D2B-6F1A0C8E7D34}` — the effect's class id.
 *
 * The helper writes this into `HKCR\CLSID` and into the audio stack's own
 * registration, and every attached endpoint's `FxProperties` names it. It is
 * part of the installed shape of the product: changing it strands every
 * machine that already has the old one attached.
 */
extern const CLSID kEngineClsid;

/** The single effect id reported through `IAudioSystemEffects2`. */
extern const GUID kEffectId;

/** The number of live objects, which is what `DllCanUnloadNow` answers with. */
extern std::atomic<long> g_object_count;

/** The only shape of audio this effect will take. */
struct ConnectionFormat {
  bool acceptable = false;
  uint32_t channels = 0;
  uint32_t rate = 0;
  /**
   * The extensible format's channel mask, or 0 for a plain format — which
   * `channel_layout.h` reads as Windows' own order for the count. It names
   * the subwoofer feed and, for the room, which speaker each channel is.
   */
  unsigned long mask = 0;
};

/**
 * Float32, 1 to 8 channels, any sample rate.
 *
 * Nothing else, and deliberately: the graph is float end to end, and an
 * effect that accepted 16-bit integers would have to convert both ways
 * around a chain whose whole point is that it does not quantise.
 */
ConnectionFormat describe_format(const WAVEFORMATEX* format);

// Effects discovery and processing are separate host operations. Offering
// IAudioSystemEffects3 supports discovery; it does not prove that Windows
// has initialized or connected this object to a processing graph.
class Apo final : public IAudioProcessingObject,
                  public IAudioProcessingObjectRT,
                  public IAudioProcessingObjectConfiguration,
                  public IAudioSystemEffects3 {
 public:
  explicit Apo(IUnknown* outer = nullptr);
  ~Apo();

  Apo(const Apo&) = delete;
  Apo& operator=(const Apo&) = delete;

  // The factory and an aggregating host own this non-delegating identity.
  IUnknown* inner_unknown() noexcept;

  // Every public interface delegates identity and lifetime to the host when
  // aggregated, or to our inner identity when created on its own.
  STDMETHODIMP QueryInterface(REFIID riid, void** object) override;
  STDMETHODIMP_(ULONG) AddRef() override;
  STDMETHODIMP_(ULONG) Release() override;

  // IAudioProcessingObject
  STDMETHODIMP Reset() override;
  STDMETHODIMP GetLatency(HNSTIME* time) override;
  STDMETHODIMP GetRegistrationProperties(APO_REG_PROPERTIES** properties)
      override;
  STDMETHODIMP Initialize(UINT32 size, BYTE* data) override;
  STDMETHODIMP IsInputFormatSupported(IAudioMediaType* opposite,
                                      IAudioMediaType* requested,
                                      IAudioMediaType** supported) override;
  STDMETHODIMP IsOutputFormatSupported(IAudioMediaType* opposite,
                                       IAudioMediaType* requested,
                                       IAudioMediaType** supported) override;
  STDMETHODIMP GetInputChannelCount(UINT32* channels) override;

  // IAudioProcessingObjectRT — the audio thread, and nothing else.
  STDMETHODIMP_(void)
  APOProcess(UINT32 input_count, APO_CONNECTION_PROPERTY** inputs,
             UINT32 output_count, APO_CONNECTION_PROPERTY** outputs) override;
  STDMETHODIMP_(UINT32) CalcInputFrames(UINT32 output_frames) override;
  STDMETHODIMP_(UINT32) CalcOutputFrames(UINT32 input_frames) override;

  // IAudioProcessingObjectConfiguration
  STDMETHODIMP LockForProcess(UINT32 input_count,
                              APO_CONNECTION_DESCRIPTOR** inputs,
                              UINT32 output_count,
                              APO_CONNECTION_DESCRIPTOR** outputs) override;
  STDMETHODIMP UnlockForProcess() override;

  // IAudioSystemEffects2 (IAudioSystemEffects itself is a marker).
  STDMETHODIMP GetEffectsList(LPGUID* effects, UINT* count,
                              HANDLE event) override;

  // IAudioSystemEffects3: the same one effect, reported as always on and
  // not switchable from the Windows sound settings — the app is its switch.
  STDMETHODIMP GetControllableSystemEffectsList(AUDIO_SYSTEMEFFECT** effects,
                                                UINT* count,
                                                HANDLE event) override;
  STDMETHODIMP SetAudioSystemEffectState(GUID effect_id,
                                         AUDIO_SYSTEMEFFECT_STATE state) override;

 private:
  class InnerUnknown final : public IUnknown {
   public:
    explicit InnerUnknown(Apo& owner) : owner_(owner) {}
    STDMETHODIMP QueryInterface(REFIID riid, void** object) override;
    STDMETHODIMP_(ULONG) AddRef() override;
    STDMETHODIMP_(ULONG) Release() override;

   private:
    Apo& owner_;
  };

  HRESULT query_inner(REFIID riid, void** object);
  /** Prefer the endpoint store; the device collection contains KS topology. */
  void read_endpoint_properties(IPropertyStore* properties);
  void read_endpoint(IMMDeviceCollection* collection, UINT index);
  /**
   * Whether this instance was created for ordinary playback.
   *
   * Windows creates a separate instance per signal-processing mode, and only
   * the default one carries what the user is listening to. An endpoint that
   * put this effect in communications or movie mode is worth a log line: it
   * is the difference between "the EQ does nothing" and "the EQ does nothing
   * while you are on a call".
   */
  bool is_default_processing_mode() const;
  /** Frees the locked resources. Never called while the audio thread runs. */
  void release_locked_state() noexcept;

  std::atomic<ULONG> references_{1};
  InnerUnknown inner_{*this};
  // Borrowed, never AddRef'd: the outer owns the inner. Holding a reference
  // back to it would make the audio graph impossible to release.
  IUnknown* controlling_unknown_;

  // Set once by `Initialize`, read by `LockForProcess`. Empty when Windows
  // gave this instance no usable endpoint properties, which the resolver
  // reads as "only configuration blocks with no `Device:` guard apply".
  Endpoint endpoint_;
  // All-zero until an init structure that carries one arrives, which is what
  // `is_default_processing_mode` reads as "the host never said".
  GUID processing_mode_ = {};
  bool initialized_ = false;

  // Locked state. `locked_` is only ever changed with the audio thread
  // stopped: Windows does not call `APOProcess` outside a lock.
  bool locked_ = false;
  uint32_t channels_ = 0;
  // Atomic where the other two are not: `GetLatency` converts frames to
  // hundred-nanosecond units with it, and Windows calls that from whichever
  // thread it likes — including while `LockForProcess` is setting it on
  // another. `channels_` and `max_frames_` are only ever read on the audio
  // thread, which does not run outside a lock.
  std::atomic<uint32_t> sample_rate_{0};
  uint32_t max_frames_ = 0;

  // `channels_ * max_frames_` samples, and one pointer into it per channel.
  // Both are allocated in `LockForProcess` because the audio thread may not.
  std::vector<float> scratch_;
  std::vector<float*> planes_;

  /**
   * Where the audio thread records that this output's engine has had the
   * stream's audio in its hands — `EngineStatus::carried`, shared by every
   * instance on the output. Taken in `LockForProcess` and dropped in
   * `release_locked_state`, so the audio thread, which runs only between
   * those two, never sees it change.
   */
  std::shared_ptr<std::atomic<bool>> carried_;
  /** False until this instance has told the watcher; audio thread only. */
  bool carried_told_ = false;
  /**
   * How long each block takes, shared by every instance on the output
   * (`block_timing.h`), on the same terms as `carried_`; and the counter's
   * rate, read with it at lock.
   */
  std::shared_ptr<BlockTiming> timing_;
  uint64_t ticks_per_second_ = 0;
  /**
   * The step of the slowest block this instance last told the watcher of
   * (`timing_step`), and how many blocks it has timed itself; audio thread
   * only until `release_locked_state`, which runs after it has stopped.
   */
  uint32_t timing_step_told_ = 0;
  uint64_t blocks_timed_ = 0;
  /**
   * The voice cleaner's late count as last read from the graph it came from:
   * a carried rack hands its count on, a crossed-to one starts again, so the
   * stream's total adds only what each graph adds while it plays. And the
   * total the watcher was last told of, by doubling steps. Audio thread.
   */
  const Graph* voice_graph_ = nullptr;
  uint32_t voice_seen_ = 0;
  uint64_t voice_told_ = 0;
  /** What a mic's rack still owes the silence after it. Audio thread. */
  SilenceFlush silence_flush_;
  /** Audio-thread identity only, never dereferenced after replacement. */
  const Graph* reported_graph_ = nullptr;

  GraphSlot slot_;
  std::unique_ptr<Log> log_;
  // Optional sharing is built by the watcher after main's graph is ready.
  // The watcher owns it until audio has stopped; callbacks only load it.
  std::atomic<SplitTap*> split_{nullptr};
  std::unique_ptr<Watcher> watcher_;
  /** The watcher's, for a stream with more than two channels. */
  ChannelMeter* channel_meter_ = nullptr;
};

}  // namespace fluideq_engine

#endif  // FLUIDEQ_ENGINE_APO_H
