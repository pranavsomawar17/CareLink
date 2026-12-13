'use client';

import { useRouter } from 'next/navigation';
import { Select } from '@/components/ui/select';

interface OrgOption {
  id: string;
  name: string;
  slug: string;
}

interface OrgSwitcherProps {
  currentSlug: string;
  organizations: OrgOption[];
}

export function OrgSwitcher({ currentSlug, organizations }: OrgSwitcherProps) {
  const router = useRouter();

  return (
    <div className="w-full">
      <label htmlFor="org-switcher" className="sr-only">
        Switch organization workspace
      </label>
      <Select
        id="org-switcher"
        value={currentSlug}
        onChange={(e) => {
          const val = e.target.value;
          if (val === '__new__') {
            router.push('/onboarding');
            return;
          }
          if (val && val !== currentSlug) {
            router.push(`/org/${val}/dashboard`);
          }
        }}
        className="min-h-[40px] text-sm font-medium"
      >
        {organizations.map((org) => (
          <option key={org.id} value={org.slug}>
            {org.name}
          </option>
        ))}
        <option value="__new__">+ New organization</option>
      </Select>
    </div>
  );
}
