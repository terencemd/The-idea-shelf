import type { User } from '../../lib/firebase';
import { SoftwareLicenseModal } from '../SoftwareLicenseModal';

export const RENTFOLIO_PRICE_PHP = 1490;

interface RentfolioLicenseModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  onSignIn: () => void;
  reason?: string;
}

export function RentfolioLicenseModal({ open, onClose, user, onSignIn, reason }: RentfolioLicenseModalProps) {
  return (
    <SoftwareLicenseModal
      open={open}
      onClose={onClose}
      user={user}
      onSignIn={onSignIn}
      productId="rentfolio"
      productTitle="Rentfolio"
      packageName="Rentfolio Full License"
      pricePhp={RENTFOLIO_PRICE_PHP}
      reason={reason}
      perks={[
        'Unlimited properties, buildings & rental units',
        'Quarterly (3 Mos) & Annual (12 Mos) ledger summaries',
        'Formatted Excel (.xlsx), CSV & JSON backup/restore',
        'Clean unwatermarked tenant billing statements',
        'Server-verified offline HTML download stamped with your email & order ID',
        'Lifetime web access across devices when signed in with Google',
      ]}
    />
  );
}
