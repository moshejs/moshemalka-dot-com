import dynamic from "next/dynamic";
import type { GetStaticProps } from "next";
import { LiveProvidersContext, NowSlot, type LiveProviders } from "@/components/NowSlot";
import { Page } from "@/components/site/Page";
import { Icon } from "@/components/site/parts";

// Client-only, since it polls; until it loads it holds its measured height.
const NowStrip = dynamic(() => import("@/components/LiveStats").then((m) => m.NowStrip), {
  ssr: false,
  loading: () => <NowSlot band="music" />,
});

type Props = { live: LiveProviders; year: number };

export const getStaticProps: GetStaticProps<Props> = async () => {
  const { liveProviders } = await import("@/lib/liveProviders");
  return { props: { live: liveProviders(), year: new Date().getFullYear() } };
};

export default function MusicPage({ live, year }: Props) {
  return (
    <Page
      path="/music"
      name="Music"
      title="Music: What Moshe Malka Is Listening To, Live"
      description="What Moshe Malka is playing right now, live from Spotify, the songs and artists he plays most, and why Hebrew, Arabic and Greek music share so many melodies."
      lede="Hebrew, Arabic, Greek and a lot of Latin pop. This is what’s on now, and what I keep going back to."
      year={year}
    >
      <div className="c-dash">
        <LiveProvidersContext.Provider value={live}>
          <NowStrip show="music" />
        </LiveProvidersContext.Provider>
        {/* Hidden in CSS when the band renders beside it. */}
        {live.spotify ? null : (
          <p className="c-nowpage__empty">
            Spotify isn&rsquo;t connected to this build, so there&rsquo;s nothing live to show here.
          </p>
        )}
      </div>
      <section className="c-section c-thread" aria-labelledby="melody-h">
        <h2 id="melody-h" className="c-h2">
          One melody, three languages
        </h2>
        <p>
          A lot of Hebrew songs are either Greek or Arabic melodies. I like following one tune back
          through its versions, and riding the melody is how I pick up the words.
        </p>
        <p>
          I also built Hebrabic, which teaches Arabic to Hebrew speakers and Hebrew
          to Arabic speakers.
        </p>
        <a className="c-textlink" href="https://hebrabic.com/" target="_blank" rel="noopener noreferrer">
          Visit Hebrabic {Icon.arrow}
        </a>
      </section>
    </Page>
  );
}
