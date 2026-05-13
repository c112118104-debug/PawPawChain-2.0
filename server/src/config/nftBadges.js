export const nftBadges = {
  "初心愛心徽章": {
    slug: "first-heart",
    imageFile: "first-heart.png",
    localPreviewUrl: "/nft-badges/first-heart.png"
  },
  "浪浪守護者徽章": {
    slug: "guardian",
    imageFile: "guardian.png",
    localPreviewUrl: "/nft-badges/guardian.png"
  },
  "飼料補給英雄徽章": {
    slug: "supply-hero",
    imageFile: "supply-hero.png",
    localPreviewUrl: "/nft-badges/supply-hero.png"
  },
  "PawPawChain 公益大使徽章": {
    slug: "ambassador",
    imageFile: "ambassador.png",
    localPreviewUrl: "/nft-badges/ambassador.png"
  }
};

export function getNftBadgeConfig(badgeName) {
  return nftBadges[badgeName] ?? nftBadges["初心愛心徽章"];
}
