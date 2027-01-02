// Admin Panel Upgrade — the fixed list of settings /admin/settings can
// edit. Plain data, no server-only imports, so both the settings router
// (server) and the settings page (client) can import it. A setting only
// gets a real effect on the app if some other file's own `getSetting`/
// `getBooleanSetting` call actually reads its key (see src/lib/settings.ts
// callers) — this manifest is the UI's registry of what's wired up, not
// a generic arbitrary-key editor.
export type SettingType = 'text' | 'textarea' | 'boolean' | 'rate_limit' | 'select';

export type SettingDefinition = {
  key: string;
  category: 'site_config' | 'feature_flag' | 'rate_limit' | 'email_template';
  label: string;
  description: string;
  type: SettingType;
  default: string;
  options?: { value: string; label: string }[];
};

export const SETTINGS_MANIFEST: SettingDefinition[] = [
  {
    key: 'site_config:group_invite_url',
    category: 'site_config',
    label: 'WhatsApp group invite link (after registration)',
    description: 'Where the "Join WhatsApp group" button goes after someone registers. Paste a new invite link here when the group is full or the link was reset.',
    type: 'text',
    default: 'https://chat.whatsapp.com/EhQWKqNGhXuGFOepBwhuge',
  },
  {
    key: 'site_config:community_whatsapp_url',
    category: 'site_config',
    label: 'Community WhatsApp link (job alerts)',
    description: 'https:// WhatsApp group/channel invite. Shown in the v2 Jobs page "Get job alerts on WhatsApp" box; the box is hidden while this is blank.',
    type: 'text',
    default: '',
  },
  {
    key: 'site_config:tagline',
    category: 'site_config',
    label: 'Site tagline',
    description: 'Shown under the logo in the site footer, on every page.',
    type: 'text',
    default: 'A trusted directory and community hub for Malayalees living in Abu Dhabi.',
  },
  {
    key: 'site_config:contact_email',
    category: 'site_config',
    label: 'Contact email',
    description: 'Shown on the Contact, About and Privacy pages and to search engines. Send a test email to it first: it must be able to receive mail.',
    type: 'text',
    default: '',
  },
  {
    key: 'site_config:contact_phone',
    category: 'site_config',
    label: 'Contact phone',
    description: 'Shown in the site footer when set. Left blank by default.',
    type: 'text',
    default: '',
  },
  {
    key: 'site_config:google_verification',
    category: 'site_config',
    label: 'Google Search Console code',
    description: 'Paste the whole "HTML tag" that Google Search Console gives you, or only its code. Then press Verify in Google.',
    type: 'text',
    default: '',
  },
  {
    key: 'site_config:bing_verification',
    category: 'site_config',
    label: 'Bing Webmaster code',
    description: 'Paste the whole meta tag that Bing Webmaster Tools gives you, or only its code. Bing also feeds ChatGPT and Copilot search.',
    type: 'text',
    default: '',
  },
  {
    key: 'feature_flag:network_members_only',
    category: 'feature_flag',
    label: 'Professional Network: group members only',
    description: 'When on, only people who registered in the Abudhabi Malayalees group can create a new network profile. Existing profiles stay.',
    type: 'boolean',
    default: 'false',
  },
  {
    key: 'feature_flag:google_places',
    category: 'feature_flag',
    label: 'Google Places autocomplete',
    description: 'Location autocomplete on /business-register and the homepage "near you" section. Has no effect unless GOOGLE_PLACES_API_KEY is also set on the server.',
    type: 'boolean',
    default: 'true',
  },
  {
    key: 'rate_limit:register',
    category: 'rate_limit',
    label: 'Registration attempts',
    description: 'How many sign-ups a single IP can attempt before being throttled.',
    type: 'rate_limit',
    default: JSON.stringify({ limit: 3, windowSeconds: 3600 }),
  },
  {
    key: 'rate_limit:photo_upload',
    category: 'rate_limit',
    label: 'Profile photo uploads',
    description: 'How many profile photo uploads a single member can make per window.',
    type: 'rate_limit',
    default: JSON.stringify({ limit: 10, windowSeconds: 86400 }),
  },
  {
    key: 'email_template:welcome_subject',
    category: 'email_template',
    label: 'Welcome email — subject',
    description: 'Sent ~1 second after signup. Placeholders: {{name}}, {{url}}.',
    type: 'text',
    default: 'Welcome to Abudhabi Malayalees!',
  },
  {
    key: 'email_template:welcome_body',
    category: 'email_template',
    label: 'Welcome email — body (HTML)',
    description: 'Placeholders: {{name}}, {{url}}.',
    type: 'textarea',
    default: `<p>Hi {{name}},</p><p>Welcome to the Abudhabi Malayalees community! Please complete your profile.</p><p><a href="{{url}}">Complete your profile &rarr;</a></p>`,
  },
  {
    key: 'email_template:profile_incomplete_subject',
    category: 'email_template',
    label: 'Incomplete-profile reminder — subject',
    description: 'Sent 3 days after signup if the profile is still under 50% complete. Placeholders: {{name}}, {{url}}, {{score}}.',
    type: 'text',
    default: 'Your profile is {{score}}% complete — finish it to get discovered',
  },
  {
    key: 'email_template:profile_incomplete_body',
    category: 'email_template',
    label: 'Incomplete-profile reminder — body (HTML)',
    description: 'Placeholders: {{name}}, {{url}}, {{score}}.',
    type: 'textarea',
    default: `<p>Hi {{name}},</p><p>Your Abudhabi Malayalees profile is only {{score}}% complete. Members with a complete profile get discovered more often in the directory.</p><p><a href="{{url}}">Finish your profile &rarr;</a></p>`,
  },
];
