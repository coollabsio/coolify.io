<script lang="ts">
  import { onMount } from "svelte";
  import { fetchReleases, type ReleasePage } from "../utils/releases";

  let { initial }: { initial: ReleasePage } = $props();

  let data = $state(initial);
  let loading = $state(false);
  let failed = $state(false);
  let list: HTMLElement;

  const hrefFor = (page: number) => (page > 1 ? `/changelog?page=${page}` : "/changelog");

  function pageFromUrl() {
    const page = Number(new URLSearchParams(location.search).get("page"));
    return Number.isInteger(page) && page > 1 ? page : 1;
  }

  // The page is a static build, so always load fresh releases in the browser.
  async function load(page: number) {
    loading = true;
    failed = false;
    try {
      data = await fetchReleases(page);
    } catch {
      failed = data.page !== page || data.releases.length === 0;
    } finally {
      loading = false;
    }
  }

  async function go(event: MouseEvent, page: number) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    history.pushState(null, "", hrefFor(page));
    await load(page);
    list.scrollIntoView({ block: "start" });
  }

  onMount(() => {
    load(pageFromUrl());
    const onPopState = () => load(pageFromUrl());
    addEventListener("popstate", onPopState);
    return () => removeEventListener("popstate", onPopState);
  });

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
</script>

<section bind:this={list} class="mx-auto mt-16 max-w-3xl scroll-mt-24 px-4 pb-16 text-left" aria-busy={loading}>
  {#if failed || data.releases.length === 0}
    <div class="card p-6 text-center text-sm text-fg-dim">
      Unable to load releases right now. See them on
      <a href="https://github.com/coollabsio/coolify/releases" class="text-fg underline decoration-fg-faint underline-offset-2" target="_blank" rel="noopener">GitHub</a>.
    </div>
  {:else}
    <div class="transition-opacity" class:opacity-50={loading}>
      {#each data.releases as release (release.tag)}
        <article class="grid gap-4 border-t border-hairline py-8 first:border-t-0 first:pt-0 md:grid-cols-[10rem_1fr] md:gap-8">
          <div class="flex flex-wrap items-center gap-x-3 gap-y-2 md:sticky md:top-20 md:flex-col md:items-start md:self-start">
            <a
              href={release.url}
              target="_blank"
              rel="noopener"
              class="inline-flex rounded-full bg-white/[0.04] px-2.5 py-0.5 font-mono text-xs text-fg-dim ring-1 ring-hairline transition-colors hover:bg-white/[0.07] hover:text-fg focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-warning"
            >
              {release.tag}
            </a>
            {#if release.prerelease}
              <span class="text-xs font-medium text-warning">Pre-release</span>
            {/if}
            {#if release.date}
              <time datetime={release.date} class="text-xs text-fg-faint">{formatDate(release.date)}</time>
            {/if}
          </div>

          <div class="min-w-0">
            {#if release.name !== release.tag}
              <h2 class="text-lg font-semibold tracking-tight text-fg">
                <a href={release.url} target="_blank" rel="noopener" class="transition-colors hover:text-warning">{release.name}</a>
              </h2>
            {/if}

            <div
              class="changelog-body prose prose-invert max-w-none min-w-0 wrap-anywhere [&>:first-child]:mt-0 [h2+&]:mt-3 text-[15px] leading-7 text-fg-dim
              prose-headings:mb-2 prose-headings:mt-6 prose-headings:font-semibold prose-headings:tracking-tight prose-headings:text-fg
              prose-h1:text-lg prose-h2:text-base prose-h3:text-[15px] prose-h4:text-[15px]
              prose-p:my-3 prose-p:text-fg-dim
              prose-a:font-normal prose-a:text-fg prose-a:underline prose-a:decoration-fg-faint prose-a:underline-offset-2 hover:prose-a:decoration-fg
              prose-strong:text-fg
              prose-ul:my-3 prose-ol:my-3 prose-li:my-1 prose-li:text-fg-dim prose-li:marker:text-fg-faint
              prose-code:rounded prose-code:bg-white/[0.06] prose-code:px-1 prose-code:py-0.5 prose-code:font-mono prose-code:text-[13px] prose-code:font-normal prose-code:text-fg prose-code:before:content-none prose-code:after:content-none
              prose-pre:rounded-lg prose-pre:bg-white/[0.04] prose-pre:ring-1 prose-pre:ring-hairline
              prose-blockquote:border-hairline prose-blockquote:font-normal prose-blockquote:not-italic prose-blockquote:text-fg-dim
              prose-hr:border-hairline
              prose-img:rounded-lg"
            >
              {@html release.body}
            </div>
          </div>
        </article>
      {/each}
    </div>
  {/if}

  {#if data.lastPage > 1 && !failed}
    <nav class="mt-8 flex items-center justify-between gap-4 border-t border-hairline pt-8" aria-label="Changelog pages">
      {#if data.page > 1}
        <a href={hrefFor(data.page - 1)} onclick={(e) => go(e, data.page - 1)} class="btn btn-neutral">Newer</a>
      {:else}
        <span></span>
      {/if}
      <span class="text-sm text-fg-faint">Page {data.page} of {data.lastPage}</span>
      {#if data.page < data.lastPage}
        <a href={hrefFor(data.page + 1)} onclick={(e) => go(e, data.page + 1)} class="btn btn-neutral">Older</a>
      {:else}
        <span></span>
      {/if}
    </nav>
  {/if}
</section>
