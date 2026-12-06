import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ChevronDown,
  FileSearch,
  Filter,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { monsters, type MonsterRecord } from "@/data/monsters";

type CrBand = "all" | "0-4" | "5-9" | "10-14" | "15-19" | "20+";

const crBands: { value: CrBand; label: string }[] = [
  { value: "all", label: "全部 CR" },
  { value: "0-4", label: "CR 0–4" },
  { value: "5-9", label: "CR 5–9" },
  { value: "10-14", label: "CR 10–14" },
  { value: "15-19", label: "CR 15–19" },
  { value: "20+", label: "CR 20+" },
];

const sectionOrder = [
  "戰鬥數據",
  "特性",
  "動作",
  "附贈動作",
  "反應",
  "傳奇動作",
  "巢穴動作",
  "環境危害",
  "剝取素材",
  "遺體搜索表",
  "捕捉規則",
  "剝取狀態",
  "護甲素材效果",
  "武器素材效果",
  "其他素材效果",
];

function crValue(cr: string) {
  if (cr.includes("/")) {
    const [numerator, denominator] = cr.split("/").map(Number);
    return denominator ? numerator / denominator : 0;
  }
  const value = Number(cr);
  return Number.isFinite(value) ? value : null;
}

function matchesCrBand(monster: MonsterRecord, band: CrBand) {
  if (band === "all") return true;
  const value = crValue(monster.cr);
  if (value === null) return false;
  if (band === "0-4") return value <= 4;
  if (band === "5-9") return value >= 5 && value <= 9;
  if (band === "10-14") return value >= 10 && value <= 14;
  if (band === "15-19") return value >= 15 && value <= 19;
  return value >= 20;
}

function shorten(text: string, max = 110) {
  const compact = text.replace(/\s+/g, " ").trim();
  return compact.length > max ? `${compact.slice(0, max)}…` : compact;
}

function highlight(text: string, query: string) {
  const keyword = query.trim();
  if (!keyword) return text;
  const index = text.toLocaleLowerCase().indexOf(keyword.toLocaleLowerCase());
  if (index < 0) return text;
  return (
    <>
      {text.slice(0, index)}
      <mark>{text.slice(index, index + keyword.length)}</mark>
      {text.slice(index + keyword.length)}
    </>
  );
}

function inlineMarkdown(value: string) {
  const tokens = value.split(/(\*\*.+?\*\*)/g);
  return tokens.map((token, index) =>
    token.startsWith("**") && token.endsWith("**") ? (
      <strong key={`${token}-${index}`}>{token.slice(2, -2)}</strong>
    ) : (
      <span key={`${token}-${index}`}>{token}</span>
    ),
  );
}

function MarkdownLines({ content, className = "" }: { content: string; className?: string }) {
  const lines = content.split("\n").filter((line) => line.trim());
  return (
    <div className={`markdown-lines ${className}`}>
      {lines.map((line, index) => (
        <p key={`${line.slice(0, 20)}-${index}`}>{inlineMarkdown(line.trim())}</p>
      ))}
    </div>
  );
}

function CarveTable({ content }: { content: string }) {
  const rows = Array.from(content.matchAll(/<tr>\s*<td>([\s\S]*?)<\/td>\s*<td>([\s\S]*?)<\/td>\s*<td>([\s\S]*?)<\/td>\s*<\/tr>/g)).map(
    (match) => match.slice(1, 4).map((cell) => cell.replace(/<[^>]+>/g, "").trim()),
  );
  const tail = content.replace(/<table[\s\S]*?<\/table>/, "").trim();
  if (!rows.length) return <MarkdownLines content={content} />;
  return (
    <>
      <div className="carve-table-wrap">
        <table className="carve-table">
          <thead>
            <tr>{rows[0].map((cell) => <th key={cell}>{cell}</th>)}</tr>
          </thead>
          <tbody>
            {rows.slice(1).map((row, index) => (
              <tr key={`${row[0]}-${index}`}>{row.map((cell, cellIndex) => <td key={`${cell}-${cellIndex}`}>{cell}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      {tail && <MarkdownLines content={tail} className="carve-tail" />}
    </>
  );
}

function SectionContent({ title, content }: { title: string; content: string }) {
  if (title === "剝取素材" || title === "捕獲素材" || title === "遺體搜索表") return <CarveTable content={content} />;
  return <MarkdownLines content={content} />;
}

function ResearchMark() {
  return (
    <div className="research-mark" aria-hidden="true">
      <span />
      <span />
      <span />
    </div>
  );
}

function CategoryChip({ category }: { category: string }) {
  return <span className="category-chip">{category}</span>;
}

function EncounterRoleChip({ role }: { role: string }) {
  if (!role) return null;
  return <span className="category-chip encounter-role-chip">{role}</span>;
}

function ResultRow({
  monster,
  active,
  query,
  onSelect,
}: {
  monster: MonsterRecord;
  active: boolean;
  query: string;
  onSelect: (monster: MonsterRecord) => void;
}) {
  return (
    <button
      type="button"
      className={`result-row ${active ? "is-active" : ""}`}
      onClick={() => onSelect(monster)}
      aria-current={active ? "true" : undefined}
    >
      <span className="row-rule" aria-hidden="true" />
      <span className="result-title">{highlight(monster.name, query)}</span>
      <span className="result-english">{highlight(monster.englishName, query)}</span>
      <span className="result-meta"><CategoryChip category={monster.category} /><EncounterRoleChip role={monster.encounterRole} /><b>CR {monster.cr}</b></span>
      <span className="result-excerpt">{shorten(monster.intro || monster.sections[0]?.content || "尚無摘要")}</span>
    </button>
  );
}

function DetailPanel({ monster }: { monster: MonsterRecord }) {
  const sections = useMemo(
    () => [...monster.sections].sort((a, b) => sectionOrder.indexOf(a.title) - sectionOrder.indexOf(b.title)),
    [monster],
  );
  const nonIntro = sections.filter((section) => section.title !== "介紹");
  return (
    <article className="detail-panel" aria-live="polite">
      <header className="detail-header">
        <div className="detail-kicker"><ResearchMark /> 怪物觀測記錄</div>
        <div className="detail-title-line">
          <div>
            <h1>{monster.name}</h1>
            <p>{monster.englishName}</p>
          </div>
        </div>
        <div className="detail-meta">
          <CategoryChip category={monster.category} />
          <EncounterRoleChip role={monster.encounterRole} />
          <span className="cr-stamp">CR <b>{monster.cr}</b></span>
          <span className="source-label">{monster.source}</span>
        </div>
      </header>

      {monster.intro && (
        <section className="intro-panel">
          <span className="intro-label">FIELD NOTE</span>
          <p>{monster.intro}</p>
        </section>
      )}

      <div className="detail-sections">
        {nonIntro.map((section) => (
          <section className={`detail-section section-${section.title}`} key={section.title}>
            <h2>{section.title}</h2>
            <SectionContent title={section.title} content={section.content} />
          </section>
        ))}
      </div>
    </article>
  );
}

export default function Home() {
  const [, setLocation] = useLocation();
  const initialId = new URLSearchParams(window.location.search).get("monster");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [crBand, setCrBand] = useState<CrBand>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(() => monsters.find((monster) => monster.id === initialId)?.id ?? monsters.find((monster) => monster.englishName === "Rathalos")?.id ?? monsters[0].id);
  const searchRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(
    () => Array.from(new Set(monsters.map((monster) => monster.category))).sort((a, b) => a.localeCompare(b, "zh-Hant")),
    [],
  );

  const visibleMonsters = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return monsters.filter((monster) => {
      const matchQuery = !normalizedQuery || monster.searchText.includes(normalizedQuery);
      const matchCategory = category === "all" || monster.category === category;
      return matchQuery && matchCategory && matchesCrBand(monster, crBand);
    });
  }, [category, crBand, query]);

  const selectedMonster = visibleMonsters.find((monster) => monster.id === selectedId) ?? visibleMonsters[0] ?? monsters[0];
  const activeFilterCount = Number(category !== "all") + Number(crBand !== "all");

  const selectMonster = (monster: MonsterRecord) => {
    setSelectedId(monster.id);
    setLocation(`/?monster=${monster.id}`);
    setFiltersOpen(false);
  };

  const clearFilters = () => {
    setQuery("");
    setCategory("all");
    setCrBand("all");
    searchRef.current?.focus();
  };

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "SELECT" || target?.tagName === "TEXTAREA") return;
      if (event.key === "/") {
        event.preventDefault();
        searchRef.current?.focus();
      }
      const currentIndex = visibleMonsters.findIndex((monster) => monster.id === selectedMonster.id);
      if (event.key === "ArrowDown" && visibleMonsters.length) {
        event.preventDefault();
        selectMonster(visibleMonsters[Math.min(currentIndex + 1, visibleMonsters.length - 1)]);
      }
      if (event.key === "ArrowUp" && visibleMonsters.length) {
        event.preventDefault();
        selectMonster(visibleMonsters[Math.max(currentIndex - 1, 0)]);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [selectedMonster.id, visibleMonsters]);

  const filterControls = (
    <div className="filter-controls">
      <div className="filter-group">
        <span className="filter-label">魔物種類</span>
        <div className="category-list">
          <button type="button" className={`filter-option ${category === "all" ? "selected" : ""}`} onClick={() => setCategory("all")}>
            <span>全部種類</span><b>{monsters.length}</b>
          </button>
          {categories.map((item) => {
            const count = monsters.filter((monster) => monster.category === item).length;
            return (
              <button key={item} type="button" className={`filter-option ${category === item ? "selected" : ""}`} onClick={() => setCategory(item)}>
                <span>{item}</span><b>{count}</b>
              </button>
            );
          })}
        </div>
      </div>
      <div className="filter-group cr-filter-group">
        <span className="filter-label">挑戰等級</span>
        <div className="cr-options">
          {crBands.map((item) => (
            <button key={item.value} type="button" className={`cr-option ${crBand === item.value ? "selected" : ""}`} onClick={() => setCrBand(item.value)}>{item.label}</button>
          ))}
        </div>
      </div>
      {activeFilterCount > 0 && <button type="button" className="clear-filters" onClick={clearFilters}><X size={14} /> 清除篩選</button>}
    </div>
  );

  return (
    <main className="atlas-shell">
      <header className="topbar">
        <a className="brand" href={import.meta.env.BASE_URL} onClick={(event) => { event.preventDefault(); clearFilters(); }}>
          <ResearchMark />
          <span><small>HUNTER'S ARCHIVE</small><strong>獵人圖鑑</strong></span>
        </a>
        <div className="database-status"><span className="status-dot" /> <b>{monsters.length}</b> 筆研究記錄</div>
      </header>

      <section className="search-zone" aria-label="搜尋怪物">
        <div className="search-wrap">
          <Search size={19} aria-hidden="true" />
          <input
            ref={searchRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜尋繁中、英文名稱、特性或素材效果…"
            aria-label="搜尋繁中、英文名稱、特性或素材效果"
          />
          {query ? <button type="button" className="query-clear" onClick={() => setQuery("")} aria-label="清除搜尋"><X size={17} /></button> : <kbd>/</kbd>}
        </div>
        <button type="button" className="mobile-filter-button" onClick={() => setFiltersOpen(true)}>
          <SlidersHorizontal size={17} /> 篩選 {activeFilterCount > 0 && <span>{activeFilterCount}</span>}
        </button>
      </section>

      <div className="workspace">
        <aside className={`filter-rail ${filtersOpen ? "mobile-open" : ""}`} aria-label="篩選條件">
          <div className="filter-heading"><span><Filter size={16} /> 篩選記錄</span><button type="button" onClick={() => setFiltersOpen(false)} aria-label="關閉篩選"><X size={18} /></button></div>
          {filterControls}
        </aside>
        {filtersOpen && <button type="button" className="filter-backdrop" aria-label="關閉篩選" onClick={() => setFiltersOpen(false)} />}

        <section className="results-pane" aria-label="搜尋結果">
          <header className="results-header">
            <div><span>查詢結果</span><strong>{visibleMonsters.length} <small>/ {monsters.length}</small></strong></div>
            <button type="button" className="sort-label">名稱排序 <ChevronDown size={15} /></button>
          </header>
          <div className="keyboard-tip"><ArrowUp size={12} /><ArrowDown size={12} /> 鍵可切換條目</div>
          <div className="result-list">
            {visibleMonsters.length ? visibleMonsters.map((monster) => (
              <ResultRow key={monster.id} monster={monster} active={monster.id === selectedMonster.id} query={query} onSelect={selectMonster} />
            )) : (
              <div className="empty-state"><FileSearch size={25} /><h2>沒有符合的研究記錄</h2><p>試著移除篩選條件，或以英文、素材與特性關鍵字搜尋。</p><button type="button" onClick={clearFilters}>重設查詢</button></div>
            )}
          </div>
        </section>

        <section className="detail-pane" aria-label="魔物詳細資料">
          <DetailPanel monster={selectedMonster} />
        </section>
      </div>

      <footer className="atlas-footer"><BookOpen size={14} /> 靜態快照｜資料來源：Monster Hunter Monster Manual｜以繁體中文檢索</footer>
    </main>
  );
}
