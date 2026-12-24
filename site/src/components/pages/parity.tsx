// Contract function × library: what each library does with every function, by the validator's last
// run (lib/parity-state.mjs has the states), grouped by utility. Above it, how many functions of
// each library are in each state, and the commit they were measured at. A build without a run
// shows which functions the usage files document.
import Link from '@/components/link';
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/notebook/page';
import { CATEGORIES, coverage, loadLibs, loadSpecs, loadStatus, loadUsageManifest } from '@/lib/data';
import { type Locale, pick, prefixOf, translator } from '@/lib/i18n';
import { PARITY_STATES, parityState, type ParityState } from '@/lib/parity-state.mjs';
import { slug } from '@/lib/prose';
import { LangIcon } from '@/components/lang-icon';
import { StatusIcon, StatusMark } from '@/components/status';
import { Breakdown } from '@/components/breakdown';
import { breakdownUrl } from '@/lib/breakdown-data';
import { functionBreakdown } from '@/lib/breakdown';
import { DocsPager } from '@/components/docs-pager.client';

const base = process.env.NEXT_PUBLIC_BASE ?? '';
const L = (locale: Locale, en: string, pt: string) => (locale === 'en' ? en : pt);
export const parityText = (locale: Locale) => ({
  title: L(locale, 'Parity matrix', 'Matriz de paridade'),
  description: L(locale, 'What each library does with every function of the contract: conforms, not verified, fails, missing or waived, from the latest run of the shared tests.', 'O que cada biblioteca faz com cada função do contrato: conforme, sem verificação, falha, falta ou dispensada, pela última execução dos testes compartilhados.'),
});

export function ParityPage({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const p = prefixOf(locale);
  const libs = loadLibs();
  const lists = breakdownUrl(base, 'parity', locale);
  const specs = loadSpecs();
  const status = loadStatus();
  const manifest = loadUsageManifest();
  const groups = CATEGORIES.map((c: any) => ({ c, specs: specs.filter((s: any) => s.category === c.id) })).filter((g: any) => g.specs.length);
  const states: ParityState[] = status ? [...PARITY_STATES] : ['ok', 'missing'];
  const { title, description } = parityText(locale);
  const when = status
    ? t('parity.fromRun', { date: new Date(status.generatedAt).toLocaleString(locale) })
    : manifest?.fetchedAt
      ? `${t('parity.fetchedAt')} ${new Date(manifest.fetchedAt).toLocaleString(locale)}.`
      : '';
  // The day as the commit has it (its author's time zone), like docs/parity.md.
  const day = (iso: string) => new Date(iso.slice(0, 10)).toLocaleDateString(locale, { timeZone: 'UTC' });
  const measured = libs.filter((lib: any) => status?.libs?.[lib.id]);
  const byState = (libId: string, state: ParityState) => Object.values(status.libs[libId].functions as Record<string, any>).filter((f) => parityState(f) === state).length;

  return (
    <DocsPage slots={{ footer: DocsPager }} full tableOfContent={{ enabled: false }}>
      <DocsTitle>{title}</DocsTitle>
      <DocsDescription>
        {description} {when}
      </DocsDescription>
      <DocsBody>
        <ul className="not-prose mb-6 flex flex-col gap-1.5 p-0 text-sm" aria-label={t('parity.legend')}>
          {states.map((s) => (
            <li key={s} className="flex items-start gap-1.5">
              <StatusIcon status={s} className="mt-0.5 size-4" />
              <span>
                <span className="font-medium">{t(`parity.short.${s}`)}</span>
                <span className="text-fd-muted-foreground">: {t(`status.${s}`)}</span>
              </span>
            </li>
          ))}
        </ul>

        {measured.length > 0 && (
          <>
            <h2 id="libraries">{t('parity.byLibrary')}</h2>
            <div className="not-prose relative overflow-x-auto" tabIndex={0} role="region" aria-label={t('parity.byLibrary')}>
              <table className="w-full border-separate border-spacing-0 text-sm tabular-nums">
                <thead>
                  <tr>
                    <th scope="col" className="border-b px-3 py-2.5 text-start font-medium text-fd-muted-foreground">{t('parity.library')}</th>
                    {states.map((s) => (
                      <th key={s} scope="col" className="border-b px-3 py-2.5 text-end font-medium">{t(`parity.short.${s}`)}</th>
                    ))}
                    <th scope="col" className="border-b px-3 py-2.5 text-end font-medium">{t('parity.casesPass')}</th>
                    <th scope="col" className="border-b px-3 py-2.5 text-start font-medium">{t('parity.commit')}</th>
                  </tr>
                </thead>
                <tbody>
                  {measured.map((lib: any) => {
                    const run = status.libs[lib.id];
                    return (
                      <tr key={lib.id}>
                        <th scope="row" className="border-b px-3 py-2 text-start font-normal">
                          <Link href={`${p}/libs/${lib.id}/`} className="inline-flex items-center gap-1.5 hover:underline">
                            <LangIcon lib={lib.id} />
                            {lib.label}
                          </Link>
                        </th>
                        {states.map((s) => (
                          <td key={s} className="border-b px-3 py-2 text-end">{byState(lib.id, s)}</td>
                        ))}
                        <td className="border-b px-3 py-2 text-end">{run.summary.testsPassed.toLocaleString(locale)}</td>
                        <td className="border-b px-3 py-2 whitespace-nowrap">
                          {run.revision && (
                            <a href={`https://github.com/${lib.repo}/commit/${run.revision}`} className="font-mono text-xs underline underline-offset-4">{run.revision.slice(0, 7)}</a>
                          )}
                          {run.revisionDate && <span className="ms-2 text-fd-muted-foreground">{day(run.revisionDate)}</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <h2 id="functions">{t('parity.byFunction')}</h2>
        <p>
          {L(
            locale,
            'The row of each utility sums up its functions. Hover over or tap a cell of that row to see what each function does.',
            'A linha de cada utilitário resume as funções dele. Passe o mouse ou toque numa célula dessa linha para ver o que cada função faz.',
          )}
        </p>
        {/* The wrapper scrolls both ways, so the header row and the function column stay in view.
            Sticky cells need an opaque background of their own: the page's paper, so they stay part of
            the table rather than cards pinned to its edge. */}
        <div className="not-prose relative -ms-2 max-h-[80vh] overflow-auto ps-2" tabIndex={0} role="region" aria-label={title}>
          <table className="w-full border-separate border-spacing-0 text-sm">
            <thead className="sticky top-0 z-20 bg-fd-background">
              <tr>
                <th scope="col" className="pinned sticky left-0 z-10 px-3 py-2.5 text-start font-medium text-fd-muted-foreground">{t('parity.function')}</th>
                {libs.map((lib: any) => (
                  <th key={lib.id} scope="col" className="border-b px-3 py-2.5 text-start font-medium">
                    <Link href={`${p}/libs/${lib.id}/`} className="inline-flex items-center gap-1.5 hover:underline">
                      <LangIcon lib={lib.id} />
                      {lib.label}
                      <span className="sr-only-static">{t('cov.libraryWord')}</span>
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            {groups.map(({ c, specs }: any) => (
              <tbody key={c.id}>
                <tr>
                  <th colSpan={libs.length + 1} scope="colgroup" className="border-b bg-fd-background px-3 pt-5 pb-2 text-start text-sm font-semibold text-fd-foreground">
                    <span className="sticky left-3">{pick(c.label, locale)}</span>
                  </th>
                </tr>
                {specs.map((spec: any) => {
                  const util = pick(spec.title, locale);
                  const per = libs.map((lib: any) => ({ lib, detail: coverage(spec, lib.id).detail, b: functionBreakdown(spec, lib.id, locale, { names: false }) }));
                  return [
                    <tr key={spec.id} className="group hover:bg-fd-accent/40">
                      <th scope="row" className="pinned sticky left-0 z-10 px-3 pt-4 pb-2 text-start font-medium">
                        <Link href={`${p}/utils/${spec.id}/`} className="hover:underline">{util}</Link>
                      </th>
                      {per.map(({ lib, b }: any) => (
                        <td key={lib.id} className="border-b px-3 pt-4 pb-2">
                          <Breakdown src={lists} id={`${spec.id}/${lib.id}`} label={`${util}, ${lib.label}: ${b.short}`} className="text-xs text-fd-muted-foreground">
                            {b.short}
                          </Breakdown>
                        </td>
                      ))}
                    </tr>,
                    ...spec.operations.map((op: any, i: number) => {
                      const name = pick(op.label, locale);
                      return (
                        <tr key={op.fnId} className="hover:bg-fd-accent/40">
                          <th scope="row" className="pinned sticky left-0 z-10 py-1.5 ps-6 pe-3 text-start font-normal">
                            <Link href={`${p}/utils/${spec.id}/#${slug(name)}`} className="hover:underline">{name}</Link>
                          </th>
                          {per.map(({ lib, detail }: any) => (
                            <td key={lib.id} className="mark">
                              <StatusMark status={detail[i].status} label={t(`parity.short.${detail[i].status}`)} />
                            </td>
                          ))}
                        </tr>
                      );
                    }),
                  ];
                })}
              </tbody>
            ))}
          </table>
        </div>
        <p>
          {L(locale, 'To add a missing function, read ', 'Para adicionar uma função que falta, leia ')}
          <Link href={`${p}/contributing/new-language/`}>{L(locale, 'Fill a gap in a library', 'Preencha uma lacuna numa biblioteca')}</Link>.
        </p>
      </DocsBody>
    </DocsPage>
  );
}
