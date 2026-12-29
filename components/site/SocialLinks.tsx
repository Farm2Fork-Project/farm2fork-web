import { SOCIAL_PROFILES, type SocialPlatform } from "@/lib/seo/site";

type Props = {
  className?: string;
  ariaLabel: string;
  analyticsPrefix: string;
  analyticsSection: string;
};

function SocialIcon({ platform }: { platform: SocialPlatform }) {
  if (platform === "youtube") {
    return (
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor">
        <path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.24 3.6-6.24 3.6Z" />
      </svg>
    );
  }
  if (platform === "facebook") {
    return (
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor">
        <path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.55c0-.93.26-1.56 1.59-1.56h1.7V4.13c-.29-.04-1.3-.13-2.47-.13-2.45 0-4.12 1.49-4.12 4.24v2.36H7.44v3.2h2.76V22h3.3Z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Server-rendered list of official Farm2Fork social profile links with GA4 click attribution. */
export function SocialLinks({ className, ariaLabel, analyticsPrefix, analyticsSection }: Props) {
  return (
    <ul className={className} aria-label={ariaLabel}>
      {SOCIAL_PROFILES.map((profile) => (
        <li key={profile.platform}>
          <a
            href={profile.url}
            target="_blank"
            rel="noopener noreferrer me"
            lang="en"
            data-analytics-cta={`${analyticsPrefix}_${profile.platform}`}
            data-analytics-section={analyticsSection}
          >
            <SocialIcon platform={profile.platform} />
            <span>{profile.label}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
