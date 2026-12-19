# <FluidEQ: System-wide parametric audio equalizer interface>
# Copyright (C) <2026>  <Ivan Carmenates Garcia>
# SPDX-License-Identifier: GPL-3.0-or-later
#
# What Windows itself does with one microphone, beside the effects registered
# on it (those are the setup helper's to list): whether it is the microphone
# apps are given by default, whether it is a Bluetooth headset's hands-free
# one, its level and mute, a boost or an automatic gain in its driver, "Listen
# to this device", whether an app may take it for itself alone, which apps are
# recording it now, and what Windows does to other sounds during a call.
#
#   -MicId <{guid}>   the capture endpoint, as the helper names it
#   -Self <path>      this app's own program, left out of the recording apps
#
# Read only: nothing here opens a stream or changes a setting. Each fact is
# read on its own and is null where Windows would not say, so one driver
# without a topology never costs the others. JSON on stdout, one object; a
# failure is an object with `ok` false.

param(
    [Parameter(Mandatory = $true)][string]$MicId,
    [string]$Self = ''
)

# Answer in UTF-8, as the app reads it -- see windows-audio-devices.ps1 and
# UTF8_OUTPUT_STATEMENT in src/main/powershell.ts (GitHub issue 39). This file
# stays ASCII for the same reason.
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)

$source = @'
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;

public static class FluidMicFacts
{
    [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
    private class MMDeviceEnumeratorComObject { }

    [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IMMDeviceEnumerator
    {
        [PreserveSig] int EnumAudioEndpoints(int dataFlow, uint stateMask, out IntPtr devices);
        [PreserveSig] int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice endpoint);
        [PreserveSig] int GetDevice([MarshalAs(UnmanagedType.LPWStr)] string id, out IMMDevice device);
    }

    [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IMMDevice
    {
        [PreserveSig] int Activate(ref Guid iid, uint context, IntPtr activationParams, [MarshalAs(UnmanagedType.IUnknown)] out object instance);
        [PreserveSig] int OpenPropertyStore(uint access, out IPropertyStore properties);
        [PreserveSig] int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id);
        [PreserveSig] int GetState(out uint state);
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct PropertyKey
    {
        public Guid Format;
        public uint Id;
        public PropertyKey(string format, uint id) { Format = new Guid(format); Id = id; }
    }

    // The 24 bytes of a PROPVARIANT on 64-bit Windows; only the three kinds
    // read here are named.
    [StructLayout(LayoutKind.Explicit, Size = 24)]
    private struct PropVariant
    {
        [FieldOffset(0)] public ushort Kind;
        [FieldOffset(8)] public short Boolean;
        [FieldOffset(8)] public uint Number;
        [FieldOffset(8)] public IntPtr Pointer;
    }

    [DllImport("ole32.dll")]
    private static extern int PropVariantClear(ref PropVariant value);

    [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IPropertyStore
    {
        [PreserveSig] int GetCount(out uint count);
        [PreserveSig] int GetAt(uint index, out PropertyKey key);
        [PreserveSig] int GetValue(ref PropertyKey key, out PropVariant value);
    }

    [ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioEndpointVolume
    {
        [PreserveSig] int RegisterControlChangeNotify(IntPtr notify);
        [PreserveSig] int UnregisterControlChangeNotify(IntPtr notify);
        [PreserveSig] int GetChannelCount(out uint count);
        [PreserveSig] int SetMasterVolumeLevel(float level, IntPtr context);
        [PreserveSig] int SetMasterVolumeLevelScalar(float level, IntPtr context);
        [PreserveSig] int GetMasterVolumeLevel(out float level);
        [PreserveSig] int GetMasterVolumeLevelScalar(out float level);
        [PreserveSig] int SetChannelVolumeLevel(uint channel, float level, IntPtr context);
        [PreserveSig] int SetChannelVolumeLevelScalar(uint channel, float level, IntPtr context);
        [PreserveSig] int GetChannelVolumeLevel(uint channel, out float level);
        [PreserveSig] int GetChannelVolumeLevelScalar(uint channel, out float level);
        [PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool mute, IntPtr context);
        [PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool mute);
    }

    [ComImport, Guid("2A07407E-6497-4A18-9787-32F79BD0D98F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IDeviceTopology
    {
        [PreserveSig] int GetConnectorCount(out uint count);
        [PreserveSig] int GetConnector(uint index, out IConnector connector);
    }

    [ComImport, Guid("9C2C4058-23F5-41DE-877A-DF3AF236A09E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IConnector
    {
        [PreserveSig] int GetType(out int type);
        [PreserveSig] int GetDataFlow(out int flow);
        [PreserveSig] int ConnectTo(IConnector other);
        [PreserveSig] int Disconnect();
        [PreserveSig] int IsConnected([MarshalAs(UnmanagedType.Bool)] out bool connected);
        [PreserveSig] int GetConnectedTo(out IConnector other);
    }

    [ComImport, Guid("AE2DE0E4-5BCA-4F2D-AA46-5D13F8FDB3A9"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IPart
    {
        [PreserveSig] int GetName([MarshalAs(UnmanagedType.LPWStr)] out string name);
        [PreserveSig] int GetLocalId(out uint id);
        [PreserveSig] int GetGlobalId([MarshalAs(UnmanagedType.LPWStr)] out string id);
        [PreserveSig] int GetPartType(out int type);
        [PreserveSig] int GetSubType(out Guid subType);
        [PreserveSig] int GetControlInterfaceCount(out uint count);
        [PreserveSig] int GetControlInterface(uint index, out IntPtr control);
        [PreserveSig] int EnumPartsIncoming(out IPartsList parts);
        [PreserveSig] int EnumPartsOutgoing(out IPartsList parts);
        [PreserveSig] int GetTopologyObject(out IDeviceTopology topology);
        [PreserveSig] int Activate(uint context, ref Guid iid, [MarshalAs(UnmanagedType.IUnknown)] out object instance);
    }

    [ComImport, Guid("6DAA848C-5EB0-45CC-AEA5-998A2CDA1FFB"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IPartsList
    {
        [PreserveSig] int GetCount(out uint count);
        [PreserveSig] int GetPart(uint index, out IPart part);
    }

    [ComImport, Guid("7FB7B48F-531D-44A2-BCB3-5AD5A134B3DC"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioVolumeLevel
    {
        [PreserveSig] int GetChannelCount(out uint count);
        [PreserveSig] int GetLevelRange(uint channel, out float minimum, out float maximum, out float step);
        [PreserveSig] int GetLevel(uint channel, out float level);
    }

    [ComImport, Guid("85401FD4-6DE4-4B9D-9869-2D6753A82F3C"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioAutoGainControl
    {
        [PreserveSig] int GetEnabled([MarshalAs(UnmanagedType.Bool)] out bool enabled);
    }

    [ComImport, Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioSessionManager2
    {
        [PreserveSig] int GetAudioSessionControl(IntPtr session, uint flags, out IntPtr control);
        [PreserveSig] int GetSimpleAudioVolume(IntPtr session, uint flags, out IntPtr volume);
        [PreserveSig] int GetSessionEnumerator(out IAudioSessionEnumerator sessions);
    }

    [ComImport, Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioSessionEnumerator
    {
        [PreserveSig] int GetCount(out int count);
        [PreserveSig] int GetSession(int index, out IAudioSessionControl2 session);
    }

    [ComImport, Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioSessionControl2
    {
        [PreserveSig] int GetState(out int state);
        [PreserveSig] int GetDisplayName(out IntPtr name);
        [PreserveSig] int SetDisplayName(IntPtr name, IntPtr context);
        [PreserveSig] int GetIconPath(out IntPtr path);
        [PreserveSig] int SetIconPath(IntPtr path, IntPtr context);
        [PreserveSig] int GetGroupingParam(out Guid group);
        [PreserveSig] int SetGroupingParam(IntPtr group, IntPtr context);
        [PreserveSig] int RegisterAudioSessionNotification(IntPtr notify);
        [PreserveSig] int UnregisterAudioSessionNotification(IntPtr notify);
        [PreserveSig] int GetSessionIdentifier(out IntPtr id);
        [PreserveSig] int GetSessionInstanceIdentifier(out IntPtr id);
        [PreserveSig] int GetProcessId(out uint process);
        [PreserveSig] int IsSystemSoundsSession();
    }

    private const int FlowCapture = 1;
    private const int RoleConsole = 0;
    private const int RoleCommunications = 2;
    private const uint ClsctxAll = 0x17;
    private const int SessionActive = 1;
    private const ushort KindBoolean = 11;
    private const ushort KindNumber = 19;
    private const ushort KindText = 31;
    // A walk up a driver's topology that has not ended by here is a loop.
    private const int DeepestWalk = 48;

    private static readonly PropertyKey FriendlyName = new PropertyKey("A45C254E-DF1C-4EFD-8020-67D146A850E0", 14);
    private static readonly PropertyKey EnumeratorName = new PropertyKey("A45C254E-DF1C-4EFD-8020-67D146A850E0", 24);
    private static readonly PropertyKey ListenToThisDevice = new PropertyKey("24DBB0FC-9311-4B3D-9CF0-18FF155639D4", 1);
    private static readonly PropertyKey AllowExclusive = new PropertyKey("B3F8FA53-0004-438E-9003-51A46E139BFC", 3);

    public class App
    {
        public string name { get; set; }
        public int process { get; set; }
    }

    public class Answer
    {
        public bool ok { get; set; }
        public string error { get; set; }
        public Nullable<bool> isDefault { get; set; }
        public Nullable<bool> isDefaultForCalls { get; set; }
        public string defaultName { get; set; }
        public string defaultForCallsName { get; set; }
        public string enumerator { get; set; }
        public Nullable<bool> listen { get; set; }
        public Nullable<bool> exclusiveAllowed { get; set; }
        public Nullable<int> level { get; set; }
        public Nullable<bool> muted { get; set; }
        public Nullable<double> boostDb { get; set; }
        public Nullable<double> boostMostDb { get; set; }
        public Nullable<bool> automaticGain { get; set; }
        public List<App> apps { get; set; }
    }

    private static string TextOf(IPropertyStore store, PropertyKey key)
    {
        PropVariant value;
        if (store.GetValue(ref key, out value) != 0) { return null; }
        try { return value.Kind == KindText ? Marshal.PtrToStringUni(value.Pointer) : null; }
        finally { PropVariantClear(ref value); }
    }

    /** A yes/no property: null where it was never written. */
    private static Nullable<bool> FlagOf(IPropertyStore store, PropertyKey key)
    {
        PropVariant value;
        if (store.GetValue(ref key, out value) != 0) { return null; }
        try
        {
            if (value.Kind == KindBoolean) { return value.Boolean != 0; }
            if (value.Kind == KindNumber) { return value.Number != 0; }
            return null;
        }
        finally { PropVariantClear(ref value); }
    }

    private static string NameOf(IMMDevice device)
    {
        IPropertyStore store;
        if (device.OpenPropertyStore(0, out store) != 0) { return null; }
        return TextOf(store, FriendlyName);
    }

    private static void ReadDefaults(IMMDeviceEnumerator enumerator, string id, Answer answer)
    {
        IMMDevice console;
        if (enumerator.GetDefaultAudioEndpoint(FlowCapture, RoleConsole, out console) == 0)
        {
            string consoleId;
            if (console.GetId(out consoleId) == 0)
            {
                answer.isDefault = string.Equals(consoleId, id, StringComparison.OrdinalIgnoreCase);
                if (answer.isDefault == false) { answer.defaultName = NameOf(console); }
            }
        }
        IMMDevice calls;
        if (enumerator.GetDefaultAudioEndpoint(FlowCapture, RoleCommunications, out calls) == 0)
        {
            string callsId;
            if (calls.GetId(out callsId) == 0)
            {
                answer.isDefaultForCalls = string.Equals(callsId, id, StringComparison.OrdinalIgnoreCase);
                if (answer.isDefaultForCalls == false) { answer.defaultForCallsName = NameOf(calls); }
            }
        }
    }

    private static void ReadLevel(IMMDevice device, Answer answer)
    {
        var iid = typeof(IAudioEndpointVolume).GUID;
        object instance;
        if (device.Activate(ref iid, ClsctxAll, IntPtr.Zero, out instance) != 0) { return; }
        var volume = (IAudioEndpointVolume)instance;
        float scalar;
        if (volume.GetMasterVolumeLevelScalar(out scalar) == 0)
        {
            answer.level = (int)Math.Round(scalar * 100.0);
        }
        bool muted;
        if (volume.GetMute(out muted) == 0) { answer.muted = muted; }
    }

    /**
     * A boost and an automatic gain, found by what the part does and never
     * by its name, which is the driver's and is translated: a level control
     * that cannot go under 0 dB only ever adds, which is what a boost is,
     * where the microphone's own level reaches far below it.
     */
    private static void ReadPart(IPart part, Answer answer)
    {
        var levelId = typeof(IAudioVolumeLevel).GUID;
        object instance;
        if (part.Activate(ClsctxAll, ref levelId, out instance) == 0)
        {
            var level = (IAudioVolumeLevel)instance;
            float minimum, maximum, step, now;
            if (level.GetLevelRange(0, out minimum, out maximum, out step) == 0
                && minimum >= 0 && maximum > minimum
                && level.GetLevel(0, out now) == 0
                && answer.boostDb == null)
            {
                answer.boostDb = Math.Round(now, 1);
                answer.boostMostDb = Math.Round(maximum, 1);
            }
        }
        var gainId = typeof(IAudioAutoGainControl).GUID;
        if (part.Activate(ClsctxAll, ref gainId, out instance) == 0)
        {
            bool enabled;
            if (((IAudioAutoGainControl)instance).GetEnabled(out enabled) == 0
                && answer.automaticGain != true)
            {
                answer.automaticGain = enabled;
            }
        }
    }

    private static void Walk(IPart part, HashSet<string> seen, int depth, Answer answer)
    {
        string id;
        if (depth > DeepestWalk || part.GetGlobalId(out id) != 0 || !seen.Add(id)) { return; }
        int type;
        // 0 is a connector, where this driver's topology ends; 1 a subunit.
        if (part.GetPartType(out type) == 0 && type == 1) { ReadPart(part, answer); }
        if (type == 0 && depth > 0) { return; }
        // A microphone is plugged in at the driver's jack, and its sound runs
        // from there on toward the apps: the parts to read are downstream.
        IPartsList onward;
        if (part.EnumPartsOutgoing(out onward) != 0 || onward == null) { return; }
        uint count;
        if (onward.GetCount(out count) != 0) { return; }
        for (uint index = 0; index < count; index += 1)
        {
            IPart next;
            if (onward.GetPart(index, out next) == 0) { Walk(next, seen, depth + 1, answer); }
        }
    }

    private static void ReadDriver(IMMDevice device, Answer answer)
    {
        var iid = typeof(IDeviceTopology).GUID;
        object instance;
        if (device.Activate(ref iid, ClsctxAll, IntPtr.Zero, out instance) != 0) { return; }
        IConnector plug;
        if (((IDeviceTopology)instance).GetConnector(0, out plug) != 0) { return; }
        IConnector jack;
        if (plug.GetConnectedTo(out jack) != 0) { return; }
        var first = jack as IPart;
        if (first == null) { return; }
        Walk(first, new HashSet<string>(), 0, answer);
    }

    private static string AppName(Process process)
    {
        try
        {
            var described = process.MainModule.FileVersionInfo.FileDescription;
            if (!string.IsNullOrWhiteSpace(described)) { return described.Trim(); }
        }
        catch (Exception) { }
        return process.ProcessName;
    }

    private static bool IsSelf(Process process, string self)
    {
        if (string.IsNullOrEmpty(self)) { return false; }
        try { return string.Equals(process.MainModule.FileName, self, StringComparison.OrdinalIgnoreCase); }
        catch (Exception) { return false; }
    }

    private static void ReadApps(IMMDevice device, string self, Answer answer)
    {
        var iid = typeof(IAudioSessionManager2).GUID;
        object instance;
        if (device.Activate(ref iid, ClsctxAll, IntPtr.Zero, out instance) != 0) { return; }
        IAudioSessionEnumerator sessions;
        if (((IAudioSessionManager2)instance).GetSessionEnumerator(out sessions) != 0) { return; }
        int count;
        if (sessions.GetCount(out count) != 0) { return; }
        var apps = new List<App>();
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        for (var index = 0; index < count; index += 1)
        {
            IAudioSessionControl2 session;
            int state;
            uint processId;
            if (sessions.GetSession(index, out session) != 0
                || session.GetState(out state) != 0 || state != SessionActive
                || session.IsSystemSoundsSession() == 0
                || session.GetProcessId(out processId) != 0 || processId == 0)
            {
                continue;
            }
            try
            {
                using (var process = Process.GetProcessById((int)processId))
                {
                    if (IsSelf(process, self)) { continue; }
                    var name = AppName(process);
                    if (seen.Add(name)) { apps.Add(new App { name = name, process = (int)processId }); }
                }
            }
            catch (Exception) { }
        }
        answer.apps = apps;
    }

    public static Answer Read(string micId, string self)
    {
        var answer = new Answer { ok = false };
        try
        {
            var id = "{0.0.1.00000000}." + micId;
            var enumerator = (IMMDeviceEnumerator)new MMDeviceEnumeratorComObject();
            IMMDevice device;
            Marshal.ThrowExceptionForHR(enumerator.GetDevice(id, out device));
            answer.ok = true;
            IPropertyStore store;
            if (device.OpenPropertyStore(0, out store) == 0)
            {
                answer.enumerator = TextOf(store, EnumeratorName);
                answer.listen = FlagOf(store, ListenToThisDevice);
                answer.exclusiveAllowed = FlagOf(store, AllowExclusive);
            }
            // Each on its own: a driver that fails one question still answers
            // the others.
            try { ReadDefaults(enumerator, id, answer); } catch (Exception) { }
            try { ReadLevel(device, answer); } catch (Exception) { }
            try { ReadDriver(device, answer); } catch (Exception) { }
            try { ReadApps(device, self, answer); } catch (Exception) { }
        }
        catch (Exception error)
        {
            answer.ok = false;
            answer.error = error.Message;
        }
        return answer;
    }
}
'@

try {
    if ($MicId -notmatch '^\{[0-9A-Fa-f]{8}-([0-9A-Fa-f]{4}-){3}[0-9A-Fa-f]{12}\}$') {
        throw 'not a microphone id'
    }
    Add-Type -TypeDefinition $source -Language CSharp
    $answer = [FluidMicFacts]::Read($MicId.ToLowerInvariant(), $Self)

    # What Windows does to other sounds while it hears a call: 0 mutes them,
    # 1 takes 80% off, 2 takes 50% off, 3 leaves them. Never written means 1.
    $ducking = $null
    try {
        $stored = Get-ItemProperty -Path 'HKCU:\Software\Microsoft\Multimedia\Audio' -Name 'UserDuckingPreference' -ErrorAction Stop
        $ducking = [int]$stored.UserDuckingPreference
    } catch {
        $ducking = 1
    }

    [ordered]@{
        ok = $answer.ok
        error = $answer.error
        isDefault = $answer.isDefault
        isDefaultForCalls = $answer.isDefaultForCalls
        defaultName = $answer.defaultName
        defaultForCallsName = $answer.defaultForCallsName
        enumerator = $answer.enumerator
        listen = $answer.listen
        exclusiveAllowed = $answer.exclusiveAllowed
        level = $answer.level
        muted = $answer.muted
        boostDb = $answer.boostDb
        boostMostDb = $answer.boostMostDb
        automaticGain = $answer.automaticGain
        apps = @($answer.apps | Where-Object { $_ } | ForEach-Object { [ordered]@{ name = $_.name; process = $_.process } })
        callsTurnOthersDown = $ducking
    } | ConvertTo-Json -Depth 4 -Compress
} catch {
    [ordered]@{ ok = $false; error = $_.Exception.Message } | ConvertTo-Json -Compress
}
