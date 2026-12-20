# <FluidEQ: System-wide parametric audio equalizer interface>
# Copyright (C) <2026>  <Ivan Carmenates Garcia>
# SPDX-License-Identifier: GPL-3.0-or-later
#
# Which microphone Windows hands to apps, and which one to call apps: the two
# places the Mic tab's microphone has to hold for its effects to be what an
# app records (Ivan, 2026-12-15: the effects were heard in the tab and missing
# from WhatsApp, whose calls microphone was another one, without the engine).
#
#   -Set <{guid}>   first makes this capture endpoint Windows' microphone for
#                   every role (console, multimedia, communications), as the
#                   output picker does for outputs (windows-audio-devices.ps1)
#
# Answers one JSON object on stdout: `apps` and `calls`, each the endpoint's
# {guid} or null where Windows has none. A failure is an object with `ok`
# false. Without -Set it changes nothing.

param([string]$Set = '')

# Answer in UTF-8, as the app reads it -- see windows-audio-devices.ps1 and
# UTF8_OUTPUT_STATEMENT in src/main/powershell.ts (GitHub issue 39). This file
# stays ASCII for the same reason.
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)

$source = @'
using System;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;

public static class FluidMicDefault
{
    [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
    private class MMDeviceEnumeratorComObject { }

    [ComImport, Guid("870AF99C-171D-4F9E-AF0D-E63DF40C2BC9")]
    private class PolicyConfigClient { }

    [ComImport, Guid("F8679F50-850A-41CF-9C72-430F290290C8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IPolicyConfig
    {
        [PreserveSig] int GetMixFormat();
        [PreserveSig] int GetDeviceFormat();
        [PreserveSig] int ResetDeviceFormat();
        [PreserveSig] int SetDeviceFormat();
        [PreserveSig] int GetProcessingPeriod();
        [PreserveSig] int SetProcessingPeriod();
        [PreserveSig] int GetShareMode();
        [PreserveSig] int SetShareMode();
        [PreserveSig] int GetPropertyValue();
        [PreserveSig] int SetPropertyValue();
        [PreserveSig] int SetDefaultEndpoint([MarshalAs(UnmanagedType.LPWStr)] string deviceId, int role);
        [PreserveSig] int SetEndpointVisibility();
    }

    [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IMMDeviceEnumerator
    {
        [PreserveSig] int EnumAudioEndpoints(int dataFlow, uint stateMask, out IMMDeviceCollection devices);
        [PreserveSig] int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice endpoint);
    }

    [ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IMMDeviceCollection
    {
        [PreserveSig] int GetCount(out uint count);
        [PreserveSig] int Item(uint index, out IMMDevice device);
    }

    [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IMMDevice
    {
        [PreserveSig] int Activate(ref Guid iid, uint context, IntPtr activationParams, out IntPtr instance);
        [PreserveSig] int OpenPropertyStore(uint access, out IntPtr properties);
        [PreserveSig] int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id);
    }

    private const int FlowCapture = 1;
    private const int RoleConsole = 0;
    private const int RoleCommunications = 2;
    private const uint StateActive = 1;

    // An endpoint id is "{0.0.1.00000000}.{guid}": the helper, the engine and
    // the app name a microphone by its last part.
    private static readonly Regex EndpointGuid =
        new Regex(@"\{[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}\}$");

    private static string GuidOf(string id)
    {
        if (id == null) { return null; }
        var match = EndpointGuid.Match(id);
        return match.Success ? match.Value.ToUpperInvariant() : null;
    }

    private static string DefaultOf(IMMDeviceEnumerator enumerator, int role)
    {
        IMMDevice device;
        if (enumerator.GetDefaultAudioEndpoint(FlowCapture, role, out device) != 0 || device == null) { return null; }
        string id;
        return device.GetId(out id) == 0 ? GuidOf(id) : null;
    }

    public static string[] Read()
    {
        var enumerator = (IMMDeviceEnumerator)new MMDeviceEnumeratorComObject();
        return new[] { DefaultOf(enumerator, RoleConsole), DefaultOf(enumerator, RoleCommunications) };
    }

    // Only an active capture endpoint is given the places: the full id is
    // taken from Windows' own list rather than built from the guid, and a
    // microphone that is unplugged or disabled is refused, not half set.
    public static void Set(string guid)
    {
        var enumerator = (IMMDeviceEnumerator)new MMDeviceEnumeratorComObject();
        IMMDeviceCollection devices;
        Marshal.ThrowExceptionForHR(enumerator.EnumAudioEndpoints(FlowCapture, StateActive, out devices));
        uint count;
        Marshal.ThrowExceptionForHR(devices.GetCount(out count));
        for (uint index = 0; index < count; index += 1)
        {
            IMMDevice device;
            string id;
            if (devices.Item(index, out device) != 0 || device.GetId(out id) != 0) { continue; }
            if (!String.Equals(GuidOf(id), guid, StringComparison.OrdinalIgnoreCase)) { continue; }
            var policy = (IPolicyConfig)new PolicyConfigClient();
            // Console, multimedia and communications, as the output picker
            // sets an output: one microphone for every app and every call.
            for (var role = 0; role <= 2; role += 1)
            {
                Marshal.ThrowExceptionForHR(policy.SetDefaultEndpoint(id, role));
            }
            return;
        }
        throw new ArgumentException("No active microphone " + guid);
    }
}
'@

try {
    Add-Type -TypeDefinition $source -Language CSharp -ErrorAction Stop
    if ($Set) {
        if ($Set -notmatch '^\{[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}\}$') {
            throw "Not a microphone id: $Set"
        }
        [FluidMicDefault]::Set($Set)
    }
    $places = [FluidMicDefault]::Read()
    [ordered]@{ ok = $true; error = $null; apps = $places[0]; calls = $places[1] } |
        ConvertTo-Json -Compress
}
catch {
    [ordered]@{ ok = $false; error = $_.Exception.Message; apps = $null; calls = $null } |
        ConvertTo-Json -Compress
}
