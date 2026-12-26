/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { execFile } from 'child_process';
import path from 'path';
import { POWERSHELL_PATH, utf8Command } from './powershell';

/**
 * Windows' own word on who signed a program: asked of the running FluidEQ and
 * of every installer the updater downloaded (`signedAutoUpdates.ts`), and of
 * the engine's setup before it asks for administrator rights
 * (`engineSetupSignature.ts`).
 */

export interface IAuthenticodeSignature {
  path: string;
  simpleName: string;
  status: string;
  subject: string;
}

export interface ISignatureVerification {
  valid: boolean;
  reason?: string;
}

export type SignatureInspector = (
  executablePath: string,
) => Promise<IAuthenticodeSignature>;

const buildPowershellScript = (executablePath: string) => {
  // A single-quoted PowerShell literal escapes an apostrophe by doubling it.
  // Keep the file name data, never syntax, even for an account name containing
  // an apostrophe. `-LiteralPath` then prevents wildcard interpretation.
  const literalPath = `'${executablePath.replace(/'/g, "''")}'`;
  return [
    `$signature = Get-AuthenticodeSignature -LiteralPath ${literalPath}`,
    '$certificate = $signature.SignerCertificate',
    '[pscustomobject]@{',
    '  path = [string]$signature.Path',
    '  status = [string]$signature.Status',
    "  subject = if ($null -eq $certificate) { '' } else { [string]$certificate.Subject }",
    "  simpleName = if ($null -eq $certificate) { '' } else { [string]$certificate.GetNameInfo([System.Security.Cryptography.X509Certificates.X509NameType]::SimpleName, $false) }",
    '} | ConvertTo-Json -Compress',
  ].join('\n');
};

/** Ask Windows, not the application, whether an executable is trusted. */
export const inspectAuthenticodeSignature: SignatureInspector = (
  executablePath,
) =>
  new Promise((resolve, reject) => {
    execFile(
      POWERSHELL_PATH,
      [
        '-NoProfile',
        '-NonInteractive',
        '-InputFormat',
        'None',
        '-Command',
        // The path comes back to be compared, and a Windows account named in
        // Chinese or with an accent put it back in another code page.
        utf8Command(buildPowershellScript(executablePath)),
      ],
      { encoding: 'utf8', windowsHide: true },
      (error, stdout, stderr) => {
        if (error) {
          reject(error);
          return;
        }
        if (stderr.trim()) {
          reject(
            new Error(
              `Authenticode verification wrote to stderr: ${stderr.trim()}`,
            ),
          );
          return;
        }
        try {
          const parsed = JSON.parse(stdout) as Partial<IAuthenticodeSignature>;
          if (
            typeof parsed.path !== 'string' ||
            typeof parsed.status !== 'string' ||
            typeof parsed.subject !== 'string' ||
            typeof parsed.simpleName !== 'string'
          ) {
            throw new Error('PowerShell returned incomplete signature data');
          }
          resolve(parsed as IAuthenticodeSignature);
        } catch (parseError) {
          reject(
            new Error(
              `Could not read Authenticode verification result: ${
                (parseError as Error).message
              }`,
            ),
          );
        }
      },
    );
  });

const isDistinguishedName = (publisherName: string) =>
  /(?:^|,)\s*[A-Za-z][A-Za-z0-9.]*=/.test(publisherName);

/**
 * Verify both Windows' trust decision and the exact publisher pinned at build
 * time. Any missing field, command failure, invalid signature, or mismatch is
 * a rejection. The same verifier protects the running executable and every
 * downloaded installer.
 */
export const verifyAuthenticodePublisher = async (
  executablePath: string,
  publisherName: string,
  inspect: SignatureInspector = inspectAuthenticodeSignature,
): Promise<ISignatureVerification> => {
  const expected = publisherName.trim();
  if (!expected) {
    return {
      valid: false,
      reason: 'no official update publisher is configured',
    };
  }

  let signature: IAuthenticodeSignature;
  try {
    signature = await inspect(executablePath);
  } catch (error) {
    return {
      valid: false,
      reason: `Authenticode verification could not be completed: ${
        (error as Error).message
      }`,
    };
  }

  if (signature.status !== 'Valid') {
    return {
      valid: false,
      reason: `Windows reported signature status ${signature.status || 'unknown'}`,
    };
  }

  const actualPublisher = isDistinguishedName(expected)
    ? signature.subject
    : signature.simpleName;
  if (actualPublisher !== expected) {
    return {
      valid: false,
      reason: `executable publisher is "${actualPublisher || 'missing'}", expected "${expected}"`,
    };
  }

  if (
    path.resolve(signature.path).toLowerCase() !==
    path.resolve(executablePath).toLowerCase()
  ) {
    return {
      valid: false,
      reason: 'Windows verified a different executable path',
    };
  }

  return { valid: true };
};

/**
 * Prove that Windows considers an executable genuinely unsigned. A valid
 * signature from any publisher is not an "unsigned build" and cannot enter the
 * GitHub channel; an indeterminate or broken signature also fails closed.
 */
export const verifyAuthenticodeUnsigned = async (
  executablePath: string,
  inspect: SignatureInspector = inspectAuthenticodeSignature,
): Promise<ISignatureVerification> => {
  let signature: IAuthenticodeSignature;
  try {
    signature = await inspect(executablePath);
  } catch (error) {
    return {
      valid: false,
      reason: `Authenticode verification could not be completed: ${
        (error as Error).message
      }`,
    };
  }

  if (
    path.resolve(signature.path).toLowerCase() !==
    path.resolve(executablePath).toLowerCase()
  ) {
    return {
      valid: false,
      reason: 'Windows verified a different executable path',
    };
  }

  if (signature.status !== 'NotSigned') {
    return {
      valid: false,
      reason:
        signature.status === 'Valid'
          ? `executable is signed by "${signature.simpleName || signature.subject || 'an unknown publisher'}"`
          : `Windows reported signature status ${signature.status || 'unknown'}`,
    };
  }

  if (signature.simpleName || signature.subject) {
    return {
      valid: false,
      reason: 'Windows returned a signer for an allegedly unsigned executable',
    };
  }

  return { valid: true };
};
