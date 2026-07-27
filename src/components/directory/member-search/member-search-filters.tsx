import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CAREER_LEVEL_VALUES, WORK_STYLE_VALUES, UAE_AREA_VALUES, KERALA_DISTRICT_VALUES } from '@/server/db/schema/enums';
import { CAREER_LEVEL_LABELS, type CareerLevel } from '@/lib/career-level';
import { WORK_STYLE_LABELS } from '@/lib/personality/labels';
import type { WorkStyle } from '@/lib/personality/questions';

const MEMBERSHIP_TYPE_VALUES = ['general', 'life', 'honorary'] as const;
const MEMBERSHIP_TYPE_LABELS: Record<(typeof MEMBERSHIP_TYPE_VALUES)[number], string> = {
  general: 'General',
  life: 'Life',
  honorary: 'Honorary',
};

const HAS_BUSINESS_VALUES = ['any', 'yes', 'no'] as const;

export type SkillOption = { id: string; name: string; slug: string; category: string | null };

// Mirrors memberSearchFiltersSchema on the server exactly (minus `page`/
// `sortBy`'s own default) -- kept as real literal-union types, not
// plain `string`, so the tRPC call site needs zero `as never` casts.
export type MemberSearchFilterValues = {
  skills: string[];
  occupation: string;
  company: string;
  uaeAreas: (typeof UAE_AREA_VALUES)[number][];
  keralaDistricts: string[];
  careerLevel: (typeof CAREER_LEVEL_VALUES)[number] | undefined;
  personalityWorkStyle: (typeof WORK_STYLE_VALUES)[number] | undefined;
  membershipType: (typeof MEMBERSHIP_TYPE_VALUES)[number] | undefined;
  hasBusiness: boolean | undefined;
  minProfileStrength: number | undefined;
};

type FilterFieldProps = {
  values: MemberSearchFilterValues;
  onChange: <K extends keyof MemberSearchFilterValues>(key: K, value: MemberSearchFilterValues[K]) => void;
  skillOptions: SkillOption[];
};

function toggleInList<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

// Hyper-Personalization Phase 3.2 -- one shared field set rendered
// inside both the desktop sidebar and the mobile slide-out drawer
// (member-advanced-search-browser.tsx), same "one filter form, two
// containers" shape as this task's own "collapsible filter sidebar
// (mobile: slide-out drawer)" ask -- the fields themselves don't differ
// by viewport, only how they're presented.
export function MemberSearchFilters({ values, onChange, skillOptions }: FilterFieldProps) {
  const [skillFilter, setSkillFilter] = useState('');
  const visibleSkills = skillFilter.trim()
    ? skillOptions.filter((s) => s.name.toLowerCase().includes(skillFilter.trim().toLowerCase()))
    : skillOptions;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="search-occupation">Occupation</Label>
        <Input
          id="search-occupation"
          placeholder="e.g. Engineer"
          value={values.occupation}
          onChange={(e) => onChange('occupation', e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="search-company">Company</Label>
        <Input
          id="search-company"
          placeholder="e.g. Etisalat"
          value={values.company}
          onChange={(e) => onChange('company', e.target.value)}
        />
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-foreground">Career level</h3>
        <Select
          value={values.careerLevel ?? 'all'}
          onValueChange={(v) => onChange('careerLevel', !v || v === 'all' ? undefined : (v as (typeof CAREER_LEVEL_VALUES)[number]))}
        >
          <SelectTrigger className="h-10 w-full rounded-lg bg-card">
            <SelectValue placeholder="Any career level" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any career level</SelectItem>
            {CAREER_LEVEL_VALUES.map((level) => (
              <SelectItem key={level} value={level}>
                {CAREER_LEVEL_LABELS[level as CareerLevel]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-foreground">Work style</h3>
        <Select
          value={values.personalityWorkStyle ?? 'all'}
          onValueChange={(v) => onChange('personalityWorkStyle', !v || v === 'all' ? undefined : (v as (typeof WORK_STYLE_VALUES)[number]))}
        >
          <SelectTrigger className="h-10 w-full rounded-lg bg-card">
            <SelectValue placeholder="Any work style" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any work style</SelectItem>
            {WORK_STYLE_VALUES.map((style) => (
              <SelectItem key={style} value={style}>
                {WORK_STYLE_LABELS[style as WorkStyle]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-foreground">Membership type</h3>
        <Select
          value={values.membershipType ?? 'all'}
          onValueChange={(v) => onChange('membershipType', !v || v === 'all' ? undefined : (v as (typeof MEMBERSHIP_TYPE_VALUES)[number]))}
        >
          <SelectTrigger className="h-10 w-full rounded-lg bg-card">
            <SelectValue placeholder="Any membership" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any membership</SelectItem>
            {MEMBERSHIP_TYPE_VALUES.map((type) => (
              <SelectItem key={type} value={type}>
                {MEMBERSHIP_TYPE_LABELS[type]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-foreground">Business owner</h3>
        <Select
          value={values.hasBusiness === undefined ? 'any' : values.hasBusiness ? 'yes' : 'no'}
          onValueChange={(v) => {
            const parsed = v as (typeof HAS_BUSINESS_VALUES)[number];
            onChange('hasBusiness', parsed === 'any' ? undefined : parsed === 'yes');
          }}
        >
          <SelectTrigger className="h-10 w-full rounded-lg bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="any">Any</SelectItem>
            <SelectItem value="yes">Has a business</SelectItem>
            <SelectItem value="no">No business</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">Min. profile strength</h3>
          <span className="text-xs text-text-secondary">{values.minProfileStrength ?? 0}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={values.minProfileStrength ?? 0}
          onChange={(e) => {
            const n = Number(e.target.value);
            onChange('minProfileStrength', n === 0 ? undefined : n);
          }}
          className="w-full accent-gold"
          aria-label="Minimum profile strength"
        />
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-foreground">UAE area</h3>
        <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto pr-1">
          {UAE_AREA_VALUES.map((area) => (
            <Label key={area} className="flex w-fit cursor-pointer items-center gap-2 text-sm text-text-secondary">
              <Checkbox
                checked={values.uaeAreas.includes(area)}
                onCheckedChange={() => onChange('uaeAreas', toggleInList(values.uaeAreas, area))}
              />
              {area}
            </Label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-foreground">Kerala district</h3>
        <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto pr-1">
          {KERALA_DISTRICT_VALUES.map((district) => (
            <Label key={district} className="flex w-fit cursor-pointer items-center gap-2 text-sm text-text-secondary">
              <Checkbox
                checked={values.keralaDistricts.includes(district)}
                onCheckedChange={() => onChange('keralaDistricts', toggleInList(values.keralaDistricts, district))}
              />
              {district}
            </Label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-foreground">Skills</h3>
        <Input
          placeholder="Filter skills..."
          value={skillFilter}
          onChange={(e) => setSkillFilter(e.target.value)}
          className="mb-2 h-9 text-sm"
        />
        <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto pr-1">
          {visibleSkills.length === 0 && <p className="text-xs text-text-secondary">No matching skills.</p>}
          {visibleSkills.map((skill) => (
            <Label key={skill.id} className="flex w-fit cursor-pointer items-center gap-2 text-sm text-text-secondary">
              <Checkbox
                checked={values.skills.includes(skill.slug)}
                onCheckedChange={() => onChange('skills', toggleInList(values.skills, skill.slug))}
              />
              {skill.name}
            </Label>
          ))}
        </div>
      </div>
    </div>
  );
}

export { MEMBERSHIP_TYPE_VALUES, MEMBERSHIP_TYPE_LABELS };
