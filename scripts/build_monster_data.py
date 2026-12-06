#!/usr/bin/env python3
"""Convert a local Markdown snapshot into the public client-side TypeScript dataset."""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_SOURCE = PROJECT_ROOT / 'source' / 'monsters'
DEFAULT_TARGET = PROJECT_ROOT / 'client' / 'src' / 'data' / 'monsters.ts'


def parse_front_matter(source: str) -> tuple[dict[str, str], str]:
    match = re.match(r'^---\n(.*?)\n---\n\n?(.*)$', source, flags=re.DOTALL)
    if not match:
        raise ValueError('Missing expected YAML front matter')
    front: dict[str, str] = {}
    for line in match.group(1).splitlines():
        key, separator, raw_value = line.partition(': ')
        if not separator:
            raise ValueError(f'Invalid front matter line: {line}')
        front[key] = json.loads(raw_value)
    return front, match.group(2).strip()


def parse_sections(body: str) -> list[dict[str, str]]:
    sections: list[dict[str, str]] = []
    for part in re.split(r'(?=^## )', body, flags=re.MULTILINE):
        match = re.match(r'^## (.+?)\n(.*)$', part, flags=re.DOTALL)
        if match:
            sections.append({'title': match.group(1).strip(), 'content': match.group(2).strip()})
    return sections


def render_dataset(records: list[dict[str, object]]) -> str:
    return (
        '// This file is generated from the current local Monster Hunter database snapshot. Do not edit by hand.\n'
        'export type MonsterSection = { title: string; content: string };\n\n'
        'export type MonsterRecord = {\n'
        '  id: string;\n  name: string;\n  englishName: string;\n  cr: string;\n'
        '  category: string; source: string; encounterRole: string;\n'
        '  intro: string;\n  sections: MonsterSection[];\n  searchText: string;\n};\n\n'
        f'export const monsters: MonsterRecord[] = {json.dumps(records, ensure_ascii=False, indent=2)};\n'
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=DEFAULT_SOURCE,
                        help='Local directory containing the Markdown snapshot; not bundled.')
    parser.add_argument('--target', type=Path, default=DEFAULT_TARGET,
                        help='Output TypeScript path, defaulting to this project dataset.')
    parser.add_argument('--expected-count', type=int, default=325)
    args = parser.parse_args()
    if not args.source.is_dir():
        raise SystemExit(f'Source directory not found: {args.source}. Supply --source PATH.')

    records: list[dict[str, object]] = []
    for path in sorted(args.source.glob('*.md')):
        front, body = parse_front_matter(path.read_text(encoding='utf-8'))
        # Keep existing opaque routing IDs, but never export source-page URL metadata.
        record_id = front.get('id') or front.get('notion_page_id')
        if not record_id:
            raise ValueError(f'Missing stable record ID: {path.name}')
        sections = parse_sections(body)
        section_map = {section['title']: section['content'] for section in sections}
        records.append({
            'id': record_id,
            'name': front['名稱'],
            'englishName': front['英文名稱'],
            'cr': front['挑戰等級_CR'],
            'category': front['種類'],
            'source': front['來源'],
            'encounterRole': front.get('遭遇定位', ''),
            'intro': section_map.get('介紹', ''),
            'sections': sections,
            'searchText': ' '.join([
                front['名稱'], front['英文名稱'], front['挑戰等級_CR'], front['種類'], body,
            ]).lower(),
        })
    records.sort(key=lambda item: (str(item['name']), str(item['englishName'])))
    if len(records) != args.expected_count:
        raise SystemExit(f'Expected {args.expected_count} records, found {len(records)}.')
    if len({record['id'] for record in records}) != len(records):
        raise SystemExit('Duplicate stable record IDs found in source files.')
    output = render_dataset(records)
    if re.search(r'https?://[^\s\"<>]*(?:notion\.so|notion\.com)', output, re.IGNORECASE):
        raise SystemExit('Private source-page URLs found in exported content. Remove them before rebuilding.')

    args.target.parent.mkdir(parents=True, exist_ok=True)
    args.target.write_text(output, encoding='utf-8')
    print(f'Wrote {len(records)} monster records to {args.target}')


if __name__ == '__main__':
    main()
