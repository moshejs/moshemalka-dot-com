import Link from "next/link";
import type { GetStaticProps } from "next";
import { Shevirah } from "@/components/Shevirah";
import { Page } from "@/components/site/Page";
import { Icon, NAME_PAGE } from "@/components/site/parts";
import type { Book } from "@/lib/library/types";

type Props = { year: number; shelf: Pick<Book, "id" | "title" | "authors">[] };

export const getStaticProps: GetStaticProps<Props> = async () => {
  const { loadLibrary } = await import("@/lib/library/load");
  const shelf = loadLibrary()
    .library.books.filter((b) => b.shelf === "judaica")
    .map(({ id, title, authors }) => ({ id, title, authors }));
  return { props: { year: new Date().getFullYear(), shelf } };
};

const ALSO = [
  {
    name: "The Name Moshe",
    url: NAME_PAGE,
    what: "Where my own name comes from: the verse in Exodus, the Hebrew and Egyptian theories, the manuscripts.",
  },
  {
    name: "Gamatria",
    url: "https://www.gamatria.app/",
    what: "A search engine for Hebrew gematria: a word’s value under 17 methods, and every word that shares it.",
  },
];

export default function KabbalahPage({ year, shelf }: Props) {
  return (
    <Page
      path="/kabbalah"
      name="Kabbalah"
      title="Kabbalah: What Moshe Malka Studies and Draws"
      description="Moshe Malka's work on Kabbalah: Shevirah, an interactive web series on the classic texts, an investigation into the name Moshe, a gematria search engine and the books behind them."
      lede="I turn old texts into moving pictures, so they’re easier to understand. This is what I’ve drawn, and the shelf it came from."
      year={year}
    >
      <Shevirah />
      <section className="c-section c-ledger" aria-labelledby="also-h">
        <div className="c-sechead">
          <h2 id="also-h" className="c-h2">
            Names and numbers
          </h2>
        </div>
        <ul className="c-ledger__rows">
          {ALSO.map((a) => (
            <li key={a.url} className="c-ledger__row">
              <div className="c-ledger__main">
                <a className="c-ledger__name" href={a.url} target="_blank" rel="noopener noreferrer">
                  {a.name} {Icon.arrow}
                </a>
                <p className="c-ledger__what">{a.what}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="c-section" aria-labelledby="shelf-h">
        <div className="c-sechead">
          <h2 id="shelf-h" className="c-h2">
            On the shelf
          </h2>
          <p className="c-secmeta">{shelf.length} books</p>
        </div>
        <ul className="c-booklist">
          {shelf.map((b) => (
            <li key={b.id} className="c-booklist__book">
              <span className="c-booklist__title">{b.title}</span>
              <span className="c-booklist__by">{b.authors.join(", ")}</span>
            </li>
          ))}
        </ul>
        <Link className="c-textlink" href="/books">
          The rest of my books {Icon.arrow}
        </Link>
      </section>
    </Page>
  );
}
