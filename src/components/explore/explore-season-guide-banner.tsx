import Image from "next/image";
import Link from "next/link";
import type { ExploreSeasonGuideBanner as BannerData } from "@/lib/catalog/explore-hero";

type Props = {
  banner: BannerData;
};

export function ExploreSeasonGuideBanner({ banner }: Props) {
  return (
    <div className="season-guide-banner-wrap" data-testid="explore-season-guide-banner">
      <Link
        href={banner.href}
        className="season-guide-banner"
        aria-label={`${banner.title}. ${banner.blurb}`}
      >
        <span className="season-guide-banner-media">
          <Image
            src={banner.imageUrl}
            alt={banner.imageAlt}
            fill
            sizes="(max-width:799px) 100vw, 420px"
            className="object-cover"
            priority
            fetchPriority="high"
          />
        </span>
        <span className="season-guide-banner-copy">
          <span className="badge badge-season">{banner.badge}</span>
          <span className="season-guide-banner-title">{banner.title}</span>
          <span className="season-guide-banner-blurb">{banner.blurb}</span>
          <span className="promo-go season-guide-banner-go">{banner.cta}</span>
        </span>
      </Link>
    </div>
  );
}
