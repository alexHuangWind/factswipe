import type { Metadata } from "next";
import { verifyChallengeToken } from "@/lib/challenge";
import { ChallengeClient } from "./ChallengeClient";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OG_IMAGE = "/og/challenge.png";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const payload = verifyChallengeToken(token);
  const title = payload
    ? `Can you beat ${payload.score}/${payload.n}? — FactSwipe`
    : "FactSwipe Challenge";
  const description =
    "Spot the fake news. Take the challenge and see if you can beat the score.";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: OG_IMAGE, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [OG_IMAGE],
    },
  };
}

export default async function ChallengePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <ChallengeClient token={token} />;
}
