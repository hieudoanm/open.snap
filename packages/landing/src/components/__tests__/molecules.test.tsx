import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { PiCamera } from 'react-icons/pi';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CTA from '../molecules/CTA';
import Features from '../molecules/Features';
import Footer from '../molecules/Footer';
import Hero from '../molecules/Hero';
import Navbar from '../molecules/Navbar';
import SectionHead from '../molecules/SectionHead';
import Terminal from '../molecules/Terminal';
import ThemeToggle, {
  DARK_THEME,
  LIGHT_THEME,
  THEME_STORAGE_KEY,
} from '../molecules/ThemeToggle';
import DetailsAutoClose from '../templates/DetailsAutoClose';
import DownloadsTemplate from '../templates/DownloadsTemplate';

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  document.documentElement.removeAttribute('data-theme');
  localStorage.clear();
});

const render = async (el: React.ReactElement) => {
  await act(async () => root.render(el));
  return container;
};

const click = async (el: Element) => {
  await act(async () => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
};

describe('CTA', () => {
  it('renders internal, external and hash links', () => {
    const html = renderToStaticMarkup(
      <CTA
        title="Ready?"
        description="Go now"
        primary={{ label: 'Download', href: '/downloads/' }}
        secondary={{ label: 'GitHub', href: 'https://x.test', external: true }}
      />
    );
    expect(html).toContain('Ready?');
    expect(html).toContain('Download');
    expect(html).toContain('target="_blank"');
  });

  it('renders hash links as anchors', () => {
    const html = renderToStaticMarkup(
      <CTA
        title="T"
        description="D"
        primary={{ label: 'Start', href: '#install' }}
      />
    );
    expect(html).toContain('href="#install"');
  });
});

describe('Features', () => {
  it('renders feature cards', () => {
    const html = renderToStaticMarkup(
      <Features
        title="Features"
        description="What it does"
        features={[{ icon: PiCamera, title: 'Shots', body: 'Takes shots' }]}
      />
    );
    expect(html).toContain('Shots');
    expect(html).toContain('Takes shots');
    expect(html).toContain('id="features"');
  });
});

describe('Footer', () => {
  it('renders name, tagline and links', () => {
    const html = renderToStaticMarkup(
      <Footer name="Open Snap" tagline="MIT" githubUrl="https://gh.test" />
    );
    expect(html).toContain('Open Snap');
    expect(html).toContain('MIT');
    expect(html).toContain('README');
  });
});

describe('Hero', () => {
  it('renders title, stats, children and buttons', () => {
    const html = renderToStaticMarkup(
      <Hero
        title="Hero title"
        description="Hero desc"
        primary={{ label: 'Go', href: '#install' }}
        secondary={{ label: 'Docs', href: '/docs/' }}
        stats={[{ value: '4', label: 'modes' }]}>
        <div>hero child</div>
      </Hero>
    );
    expect(html).toContain('Hero title');
    expect(html).toContain('hero child');
    expect(html).toContain('modes');
    expect(html).toContain('href="/docs"');
  });

  it('renders external secondary link', () => {
    const html = renderToStaticMarkup(
      <Hero
        title="T"
        description="D"
        primary={{ label: 'Go', href: '/x' }}
        secondary={{ label: 'Ext', href: 'https://x.test', external: true }}
        stats={[]}
      />
    );
    expect(html).toContain('target="_blank"');
  });
});

describe('Navbar', () => {
  const props = {
    name: 'Open Snap',
    logoSrc: '/logo.svg',
    links: [
      { label: 'Features', href: '#features' },
      { label: 'Downloads', href: '/downloads/' },
    ],
    githubUrl: 'https://gh.test',
  };

  it('renders brand, links and github button', () => {
    const html = renderToStaticMarkup(<Navbar {...props} />);
    expect(html).toContain('Open Snap');
    expect(html).toContain('/logo.svg');
    expect(html).toContain('Downloads');
    expect(html).toContain('https://gh.test');
  });

  it('opens and closes dropdown groups on click', async () => {
    await render(
      <Navbar
        {...props}
        groups={[
          {
            label: 'Docs',
            items: [{ label: 'Intro', href: '/docs/intro/' }],
          },
        ]}
      />
    );
    const toggle = container.querySelector('button[aria-haspopup]')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    await click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(container.textContent).toContain('Intro');
    await click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('closes the dropdown when navigating', async () => {
    await render(
      <Navbar
        {...props}
        groups={[
          { label: 'Docs', items: [{ label: 'Intro', href: '/docs/intro/' }] },
        ]}
      />
    );
    await click(container.querySelector('button[aria-haspopup]')!);
    const item = container.querySelector('ul a')!;
    await click(item);
    expect(
      container
        .querySelector('button[aria-haspopup]')!
        .getAttribute('aria-expanded')
    ).toBe('false');
  });
});

describe('SectionHead', () => {
  it('renders title and description', () => {
    const html = renderToStaticMarkup(
      <SectionHead title="Head" description="Sub" />
    );
    expect(html).toContain('Head');
    expect(html).toContain('Sub');
  });
});

describe('Terminal', () => {
  it('renders prompt lines with tokenized output', () => {
    const html = renderToStaticMarkup(
      <Terminal
        lines={[
          '$ open-snap --flag "a string" https://example.com:8080/path',
          '{"key": "value"}',
          'Error: FAILED',
          'NAME=value',
          '# comment',
        ]}
      />
    );
    expect(html).toContain('data-prefix="$"');
    expect(html).toContain('data-prefix="#"');
    expect(html).toContain('open-snap');
    expect(html).toContain('https://example.com:8080/path');
    expect(html).toContain('FAILED');
  });

  it('applies extra class names', () => {
    const html = renderToStaticMarkup(
      <Terminal lines={['plain output']} className="wide" />
    );
    expect(html).toContain('wide');
    expect(html).toContain('plain output');
  });
});

describe('ThemeToggle', () => {
  it('toggles the theme and persists it', async () => {
    document.documentElement.setAttribute('data-theme', LIGHT_THEME);
    await render(<ThemeToggle />);
    const button = container.querySelector('button')!;
    await click(button);
    expect(document.documentElement.getAttribute('data-theme')).toBe(
      DARK_THEME
    );
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe(DARK_THEME);
    await click(button);
    expect(document.documentElement.getAttribute('data-theme')).toBe(
      LIGHT_THEME
    );
  });

  it('uses the default class when none is given', async () => {
    await render(<ThemeToggle />);
    expect(container.querySelector('button')!.className).toContain('btn-ghost');
  });

  it('survives localStorage failures', async () => {
    document.documentElement.setAttribute('data-theme', LIGHT_THEME);
    const setItem = localStorage.setItem.bind(localStorage);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    await render(<ThemeToggle />);
    await click(container.querySelector('button')!);
    expect(document.documentElement.getAttribute('data-theme')).toBe(
      DARK_THEME
    );
    vi.restoreAllMocks();
    void setItem;
  });
});

describe('DetailsAutoClose', () => {
  it('closes open details when clicking outside', async () => {
    await render(
      <DetailsAutoClose>
        <details open>
          <summary>summary</summary>content
        </details>
      </DetailsAutoClose>
    );
    const details = container.querySelector('details')!;
    expect(details.hasAttribute('open')).toBe(true);
    await act(async () => {
      document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(details.hasAttribute('open')).toBe(false);
  });

  it('keeps details open when clicking inside', async () => {
    await render(
      <DetailsAutoClose>
        <details open>
          <summary>summary</summary>content
        </details>
      </DetailsAutoClose>
    );
    const details = container.querySelector('details')!;
    await act(async () => {
      details.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    expect(details.hasAttribute('open')).toBe(true);
  });
});

describe('DownloadsTemplate', () => {
  const base = {
    title: 'Download X',
    tagline: 'tagline',
    releaseUrl: 'https://gh.test/releases/latest',
  };

  it('renders sections, assets, guide links and panels', () => {
    const html = renderToStaticMarkup(
      <DownloadsTemplate
        {...base}
        sections={[
          {
            title: 'CLI',
            icon: PiCamera,
            cells: [
              {
                name: 'macOS (Silicon)',
                icon: PiCamera,
                desc: 'M1+',
                command: 'brew install x',
                guide: '/docs/install/',
                assets: [{ label: 'ARM', href: '/arm' }],
              },
            ],
          },
        ]}
        panels={[
          { title: 'Panel A', body: 'body text', command: 'run this' },
          { title: 'Panel B', content: <p>raw content</p> },
        ]}
      />
    );
    expect(html).toContain('Download X');
    expect(html).toContain('latest release');
    expect(html).toContain('macOS (Silicon)');
    expect(html).toContain('brew install x');
    expect(html).toContain('How to install');
    expect(html).toContain('run this');
    expect(html).toContain('raw content');
  });

  it('merges platform variants in dropdown mode', () => {
    const html = renderToStaticMarkup(
      <DownloadsTemplate
        {...base}
        sections={[
          {
            title: 'CLI',
            dropdown: true,
            cells: [
              {
                name: 'macOS (Silicon)',
                icon: PiCamera,
                desc: 'Apple Silicon',
                assets: [{ label: '.zip', href: '/silicon' }],
              },
              {
                name: 'macOS (Intel)',
                icon: PiCamera,
                desc: 'Intel Macs',
                assets: [{ label: '.zip', href: '/intel' }],
              },
            ],
          },
        ]}
      />
    );
    expect(html).toContain('macOS</h3>');
    expect(html).toContain('Silicon .zip');
    expect(html).toContain('Intel .zip');
  });

  it('does not duplicate labels when asset labels differ', () => {
    const html = renderToStaticMarkup(
      <DownloadsTemplate
        {...base}
        sections={[
          {
            title: 'CLI',
            dropdown: true,
            cells: [
              {
                name: 'macOS (Silicon)',
                icon: PiCamera,
                desc: 'A',
                assets: [{ label: 'silicon-binary', href: '/s' }],
              },
              {
                name: 'macOS (Intel)',
                icon: PiCamera,
                desc: 'B',
                assets: [{ label: 'intel-binary', href: '/i' }],
              },
            ],
          },
        ]}
      />
    );
    expect(html).toContain('silicon-binary');
    expect(html).not.toContain('Silicon silicon-binary');
  });

  it('hides empty sections and renders plain cells without dropdowns', () => {
    const html = renderToStaticMarkup(
      <DownloadsTemplate
        {...base}
        sections={[
          { title: 'Empty', cells: [] },
          {
            dropdown: true,
            cells: [
              {
                name: 'Single',
                icon: PiCamera,
                desc: 'd',
                plain: true,
                assets: [{ label: 'one', href: '/one' }],
              },
            ],
          },
        ]}
      />
    );
    expect(html).not.toContain('Empty</h2>');
    expect(html).toContain('Single');
  });

  it('renders untitled sections and children without main wrapper', () => {
    const html = renderToStaticMarkup(
      <DownloadsTemplate
        title="T"
        main={false}
        sections={[
          {
            cells: [
              {
                name: 'Thing',
                icon: PiCamera,
                desc: 'd',
                assets: [{ label: 'dl', href: '/dl' }],
              },
            ],
          },
        ]}>
        <div>extra child</div>
      </DownloadsTemplate>
    );
    expect(html).toContain('extra child');
    expect(html).toContain('Thing');
    expect(html.startsWith('<main>')).toBe(false);
  });
});
