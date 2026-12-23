/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import type { IOpraCurve, IOpraProduct } from 'common/constants';
import { headphonePageUrl } from 'common/headphonePage';
import { DeviceHand } from '../device/deviceStage';
import { useTranslation } from '../utils/I18nContext';

/**
 * A line of the credit, which a theme's device writes in its own letters; one
 * it is not told of has no link (a curve whose maker gave none).
 */
const CreditLink = ({
  id,
  href,
  children,
}: {
  id: string;
  href: string;
  children: ReactNode;
}) => (
  <DeviceHand id={id} control={{ text: {} }}>
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  </DeviceHand>
);

/** Who made the curve in hand, and where it and its headphone are kept. */
const OpraCurveCredit = ({
  curve,
  product,
}: {
  curve: IOpraCurve;
  product: IOpraProduct | undefined;
}) => {
  const { t } = useTranslation();
  return (
    <p className="opra-curve-credit">
      {t('opra.createdBy', { author: curve.author })}
      {' · '}
      {t('opra.distributedBy')}
      {curve.link && (
        <>
          {' · '}
          <CreditLink id="credit.source" href={curve.link}>
            {t('opra.source')}
          </CreditLink>
        </>
      )}
      {/* The headphone's page on fluideq.com: every correction for it drawn
          and credited, and each as Equalizer APO text to share. Opened in
          the browser like every external link here. */}
      {product && (
        <>
          {' · '}
          <CreditLink
            id="credit.site"
            href={headphonePageUrl(product.vendor, product.name)}
          >
            {t('opra.onSite')}
          </CreditLink>
        </>
      )}
    </p>
  );
};

export default OpraCurveCredit;
