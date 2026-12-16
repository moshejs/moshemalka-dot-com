import Link from "next/link";
import type { GetStaticProps } from "next";
import { Page } from "@/components/site/Page";
import { Icon, SITE_URL } from "@/components/site/parts";
import type { Shelf } from "@/lib/library/types";

type Row = { id: string; title: string; subtitle: string | null; by: string; year: number | null };
type Props = { year: number; total: number; shelves: (Shelf & { books: Row[] })[] };

// Only what the list prints reaches the client: the full records carry
// descriptions and cover data the 3D study needs and this page doesn't.
export const getStaticProps: GetStaticProps<Props> = async () => {
  const { loadLibrary } = await import("@/lib/library/load");
  const { library } = loadLibrary();
  const shelves = library.shelves.map((s) => ({
    ...s,
    books: library.books
      .filter((b) => b.shelf === s.id)
      .map((b) => ({
        id: b.id,
        title: b.title,
        subtitle: b.subtitle ?? null,
        by: b.authors.join(", "),
        year: b.publishedYear ?? null,
      })),
  }));
  return { props: { year: new Date().getFullYear(), total: library.books.length, shelves } };
};

export default function BooksPage({ year, total, shelves }: Props) {
  return (
    <Page
      path="/books"
      name="Books"
      title={`Books: ${total} From Moshe Malka's Shelves`}
      description={`The ${total} books on Moshe Malka's shelves, by subject: code, psychology, persuasion, money, strategy, literature, Kabbalah and the coursework he kept.`}
      lede={
        <>
          {total} books on {shelves.length} shelves. You can also walk around them in{" "}
          <Link href="/study">the library, in 3D</Link>.
        </>
      }
      year={year}
      type="CollectionPage"
      extra={[
        {
          "@type": "ItemList",
          "@id": `${SITE_URL}/books#shelves`,
          name: "Moshe Malka's bookshelves",
          numberOfItems: shelves.length,
          itemListElement: shelves.map((s, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: s.label,
            url: `${SITE_URL}/books#${s.id}`,
          })),
        },
      ]}
    >
      <nav aria-label="Shelves">
        <ul className="c-shelfnav">
          {shelves.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`}>
                {s.label} <span className="c-shelfnav__n">{s.books.length}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {shelves.map((s) => (
        <section key={s.id} className="c-section c-section--tight" id={s.id} aria-labelledby={`${s.id}-h`}>
          <div className="c-sechead">
            <h2 id={`${s.id}-h`} className="c-h2">
              {s.label}
            </h2>
            <p className="c-secmeta">{s.books.length} books</p>
          </div>
          <ul className="c-booklist">
            {s.books.map((b) => (
              <li key={b.id} className="c-booklist__book">
                <span className="c-booklist__title">{b.title}</span>
                <span className="c-booklist__by">{[b.by, b.year].filter(Boolean).join(" · ")}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="c-booklist__go">
        <Link className="c-textlink" href="/study">
          Open the library {Icon.arrow}
        </Link>
      </p>
    </Page>
  );
}
