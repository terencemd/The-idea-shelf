import type { User } from '../../lib/firebase';
import { SoftwareLicenseModal } from '../SoftwareLicenseModal';

export const SHIFTCRAFT_PRICE_PHP = 1290;

interface ShiftCraftLicenseModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  onSignIn: () => void;
  reason?: string;
}

export function ShiftCraftLicenseModal({ open, onClose, user, onSignIn, reason }: ShiftCraftLicenseModalProps) {
  return (
    <SoftwareLicenseModal
      open={open}
      onClose={onClose}
      user={user}
      onSignIn={onSignIn}
      productId="shiftcraft"
      productTitle="ShiftCraft"
      packageName="ShiftCraft Full License"
      pricePhp={SHIFTCRAFT_PRICE_PHP}
      reason={reason}
      perks={[
        'Unlimited active employees & departments',
        '2-Week & full Month roster views',
        'Formatted Excel (.xlsx), CSV & JSON backup/restore',
        'Clean unwatermarked landscape wall printing',
        'Server-verified offline HTML download stamped with your email & order ID',
        'Lifetime web access across devices when signed in with Google',
      ]}
    />
  );
}
