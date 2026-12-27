import Link from 'next/link';

import HomeProductGrid from '../components/marketplace/home-product-grid';
import AIProductRecommendations from '../components/marketplace/ai-product-recommendations';

const categories = [
  {
    name: 'Website Templates',
    description: 'Modern layouts for websites and web applications.',
    symbol: '</>',
    count: '01',
    gradient: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)',
    foreground: '#1e40af',
    href: '/products?category=website-templates',
  },
  {
    name: 'UI Kits & Components',
    description: 'Beautiful components and ready-to-use interfaces.',
    symbol: '▦',
    count: '02',
    gradient: 'linear-gradient(135deg, #ccfbf1 0%, #99f6e4 100%)',
    foreground: '#115e59',
    href: '/products?category=ui-kits',
  },
  {
    name: 'Source Code',
    description: 'Developer resources to accelerate your projects.',
    symbol: '{ }',
    count: '03',
    gradient: 'linear-gradient(135deg, #ede9fe 0%, #ddd6fe 100%)',
    foreground: '#5b21b6',
    href: '/products?category=source-code',
  },
  {
    name: 'Graphics & Illustrations',
    description: 'Creative visuals for your next big idea.',
    symbol: '✳',
    count: '04',
    gradient: 'linear-gradient(135deg, #fce7f3 0%, #fbcfe8 100%)',
    foreground: '#9d174d',
    href: '/products?category=graphics',
  },
  {
    name: 'E-books & Guides',
    description: 'Knowledge and resources to help you grow.',
    symbol: '▤',
    count: '05',
    gradient: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
    foreground: '#92400e',
    href: '/products?category=ebooks',
  },
  {
    name: 'Presentation Templates',
    description: 'Polished presentations for every occasion.',
    symbol: '▱',
    count: '06',
    gradient: 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)',
    foreground: '#3730a3',
    href: '/products?category=presentations',
  },
];

const benefits = [
  {
    number: '01',
    icon: '◇',
    title: 'Discover Quality Assets',
    description:
      'Explore a marketplace designed to make finding useful digital resources easier.',
  },
  {
    number: '02',
    icon: '↗',
    title: 'Secure Purchases',
    description:
      'A verified payment flow and transparent product information help customers purchase confidently.',
  },
  {
    number: '03',
    icon: '↓',
    title: 'Instant Downloads',
    description:
      'Access your purchased digital products through your personal buyer workspace.',
  },
  {
    number: '04',
    icon: '✳',
    title: 'Creator Friendly',
    description:
      'Independent creators can showcase their work and manage their digital products.',
  },
];

const steps = [
  {
    number: '01',
    title: 'Discover',
    description:
      'Browse different categories and find digital resources that fit your needs.',
  },
  {
    number: '02',
    title: 'Choose',
    description:
      'Review product information, creator details and available previews.',
  },
  {
    number: '03',
    title: 'Create',
    description:
      'Use your digital assets to bring your ideas and projects to life.',
  },
];

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description: string;
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: SectionHeadingProps) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
        {eyebrow}
      </p>

      <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#101b32] sm:text-4xl">
        {title}
      </h2>

      <p className="mt-4 text-sm leading-7 text-slate-500 sm:text-base">
        {description}
      </p>
    </div>
  );
}

export default function Home() {
  return (
    <div className="overflow-hidden bg-[#f8fafc]">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#101b32] text-white">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[600px] w-[600px] rounded-full bg-teal-400/10 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-48 -left-40 h-[500px] w-[500px] rounded-full bg-blue-500/10 blur-[100px]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-2 lg:px-8 lg:py-28">
          {/* Hero Content */}
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/25 bg-teal-300/10 px-4 py-2">
              <span className="h-2 w-2 rounded-full bg-teal-400" />

              <span className="text-xs font-semibold tracking-wide text-teal-200">
                Your creative journey starts here
              </span>
            </div>

            <h1 className="mt-8 max-w-2xl text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl lg:text-[64px]">
              The right digital
              <br />
              assets make
              <br />
              <span className="text-teal-300">ideas happen.</span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
              Discover website templates, UI kits, source code, graphics and
              creative resources. Everything you need to build your next great
              project.
            </p>

            {/* Search */}
            <form
              action="/products"
              method="GET"
              className="mt-9 flex max-w-xl flex-col gap-3 rounded-2xl bg-white p-2 shadow-2xl shadow-black/20 sm:flex-row"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3 px-3">
                <span
                  className="text-xl text-slate-400"
                  aria-hidden="true"
                >
                  ⌕
                </span>

                <input
                  type="search"
                  name="search"
                  placeholder="Search templates, UI kits, graphics..."
                  aria-label="Search digital products"
                  className="min-w-0 flex-1 bg-transparent py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
                />
              </div>

              <button
                type="submit"
                className="rounded-xl bg-teal-500 px-7 py-3.5 text-sm font-bold text-[#101b32] transition hover:bg-teal-300"
              >
                Search Assets
              </button>
            </form>

            <div className="mt-7 flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span>Explore:</span>

              {[
                'Website Templates',
                'UI Kits',
                'Graphics',
                'Source Code',
              ].map((item) => (
                <Link
                  key={item}
                  href={`/products?search=${encodeURIComponent(item)}`}
                  className="rounded-full border border-white/15 px-3 py-1.5 transition hover:border-teal-300/50 hover:text-teal-200"
                >
                  {item}
                </Link>
              ))}
            </div>
          </div>

          {/* Hero Visual */}
          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute inset-10 rounded-full bg-teal-400/20 blur-[80px]" />

            <div className="relative rounded-[32px] border border-white/10 bg-white/[0.06] p-4 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-5">
                <div>
                  <p className="text-xs font-semibold text-teal-300">
                    PIXELMART COLLECTION
                  </p>
                  <h2 className="mt-1 text-lg font-bold">
                    Creative Resources
                  </h2>
                </div>

                <span className="rounded-xl bg-teal-400/15 px-3 py-2 text-xs font-bold text-teal-300">
                  Explore
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="overflow-hidden rounded-2xl bg-[#dbeafe] p-4 text-blue-900 sm:p-5">
                  <div className="flex h-28 items-center justify-center rounded-xl bg-gradient-to-br from-blue-400 to-indigo-600 text-4xl font-bold text-white shadow-lg sm:h-36">
                    UI
                  </div>
                  <p className="mt-4 text-sm font-bold">
                    Interface Design
                  </p>
                  <p className="mt-1 text-xs text-blue-800/70">
                    UI Kits & Components
                  </p>
                </div>

                <div className="mt-7 overflow-hidden rounded-2xl bg-[#ccfbf1] p-4 text-teal-900 sm:p-5">
                  <div className="flex h-28 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-700 text-4xl font-bold text-white shadow-lg sm:h-36">
                    {'</>'}
                  </div>
                  <p className="mt-4 text-sm font-bold">
                    Web Development
                  </p>
                  <p className="mt-1 text-xs text-teal-800/70">
                    Templates & Code
                  </p>
                </div>

                <div className="overflow-hidden rounded-2xl bg-[#fce7f3] p-4 text-pink-900 sm:p-5">
                  <div className="flex h-28 items-center justify-center rounded-xl bg-gradient-to-br from-pink-400 to-rose-600 text-5xl text-white shadow-lg sm:h-36">
                    ✳
                  </div>
                  <p className="mt-4 text-sm font-bold">
                    Visual Creativity
                  </p>
                  <p className="mt-1 text-xs text-pink-800/70">
                    Graphics & Illustrations
                  </p>
                </div>

                <div className="mt-7 overflow-hidden rounded-2xl bg-[#ede9fe] p-4 text-violet-900 sm:p-5">
                  <div className="flex h-28 items-center justify-center rounded-xl bg-gradient-to-br from-violet-400 to-purple-700 text-5xl text-white shadow-lg sm:h-36">
                    ▤
                  </div>
                  <p className="mt-4 text-sm font-bold">
                    Knowledge
                  </p>
                  <p className="mt-1 text-xs text-violet-800/70">
                    E-books & Resources
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.05] p-4">
                <div>
                  <p className="text-xs text-slate-400">
                    Made for your next big idea
                  </p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    Create. Discover. Grow.
                  </p>
                </div>

                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-400 text-xl font-bold text-[#101b32]">
                  ↗
                </span>
              </div>
            </div>

            <div className="absolute -left-5 top-1/3 hidden rounded-2xl border border-white/10 bg-[#1b2a45] px-4 py-3 shadow-xl sm:block">
              <p className="text-xs font-semibold text-teal-300">
                DIGITAL ASSETS
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Made for creators
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* AI Product Recommendations */}
      <AIProductRecommendations />

      {/* Categories */}
      <section
        id="categories"
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <SectionHeading
            eyebrow="Explore collections"
            title="Find your creative category."
            description="From development resources to visual assets, explore digital products across different creative fields."
          />

          <Link
            href="/products"
            className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-teal-700 transition hover:text-teal-900"
          >
            Explore all categories <span>↗</span>
          </Link>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Link
              key={category.name}
              href={category.href}
              className="group overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-teal-300 hover:shadow-xl hover:shadow-slate-200/60"
            >
              <div
                className="flex h-36 items-center justify-center rounded-2xl text-5xl font-black transition duration-300 group-hover:scale-[1.02]"
                style={{
                  background: category.gradient,
                  color: category.foreground,
                }}
              >
                {category.symbol}
              </div>

              <div className="mt-5 flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#101b32]">
                    {category.name}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {category.description}
                  </p>
                </div>

                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition group-hover:bg-teal-500 group-hover:text-white">
                  ↗
                </span>
              </div>

              <p className="mt-5 text-[10px] font-bold tracking-[0.16em] text-slate-400">
                COLLECTION {category.count}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products - Latest Approved Products */}
      <section id="featured-products" className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="Handpicked collection"
              title="Featured products."
              description="Explore selected digital assets that help turn creative ideas into real projects."
            />

            <Link
              href="/products"
              className="text-sm font-bold text-teal-700 hover:text-teal-900"
            >
              Explore marketplace ↗
            </Link>
          </div>

          <div className="mt-10">
            <HomeProductGrid
              sort="newest"
              emptyTitle="Our featured collection is being prepared."
              emptyDescription="Approved product listings will appear here when creators publish their digital assets."
            />
          </div>
        </div>
      </section>

      {/* Why PixelMart */}
      <section
        id="why-pixelmart"
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <SectionHeading
          eyebrow="Why PixelMart"
          title="More than just a marketplace."
          description="We aim to make discovering, purchasing and selling digital resources a simple and transparent experience."
        />

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((benefit) => (
            <article
              key={benefit.number}
              className="rounded-3xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-2xl font-bold text-teal-700">
                  {benefit.icon}
                </span>

                <span className="text-xs font-bold tracking-widest text-slate-300">
                  {benefit.number}
                </span>
              </div>

              <h3 className="mt-7 text-base font-bold text-[#101b32]">
                {benefit.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-500">
                {benefit.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Trending Products - Popular Approved Products */}
      <section id="trending-products" className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Discover what is popular"
            title="Trending in the marketplace."
            description="Explore popular resources based on product sales, customer ratings and marketplace activity."
          />

          <div className="mt-10">
            <HomeProductGrid
              sort="popular"
              emptyTitle="Trending assets will appear here."
              emptyDescription="Popularity rankings will be based on actual marketplace activity, including product sales and customer reviews."
            />
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
            Simple by design
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#101b32] sm:text-4xl">
            Discover your next favorite asset.
          </h2>

          <p className="mt-4 text-sm leading-7 text-slate-500">
            A straightforward experience from finding digital resources to
            using them in your projects.
          </p>
        </div>

        <div className="relative mt-14 grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <article
              key={step.number}
              className="relative rounded-3xl border border-slate-200 bg-white p-7"
            >
              <span className="text-sm font-black tracking-widest text-teal-600">
                STEP {step.number}
              </span>

              <h3 className="mt-6 text-xl font-bold text-[#101b32]">
                {step.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-500">
                {step.description}
              </p>

              {index < 2 && (
                <span className="absolute -right-4 top-1/2 z-10 hidden -translate-y-1/2 text-2xl text-teal-500 md:block">
                  →
                </span>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Featured Creators */}
      <section id="creators" className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Independent creators"
            title="Discover the people behind the work."
            description="Meet independent digital creators and explore their creative collections."
          />

          <div className="mt-10">
            <div className="flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center sm:py-16">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-2xl text-teal-700">
                ✳
              </div>

              <h3 className="mt-5 text-lg font-bold text-[#101b32]">
                Creator profiles are coming soon.
              </h3>

              <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">
                Approved seller profiles and their published product
                collections will be showcased here.
              </p>

              <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-teal-700">
                More to discover soon
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Customer Reviews */}
      <section
        id="customer-reviews"
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <SectionHeading
          eyebrow="Community feedback"
          title="Experiences that matter."
          description="Verified customer feedback will help buyers make informed decisions about digital products."
        />

        <div className="mt-10">
          <div className="flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center sm:py-16">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-2xl text-teal-700">
              ✳
            </div>

            <h3 className="mt-5 text-lg font-bold text-[#101b32]">
              Customer reviews will appear here.
            </h3>

            <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">
              Reviews from verified purchasers will be displayed after
              eligible customers begin purchasing and reviewing products.
            </p>

            <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-teal-700">
              More to discover soon
            </p>
          </div>
        </div>
      </section>

      {/* Become a Creator CTA */}
      <section
        id="become-a-creator"
        className="bg-[#101b32] px-4 py-20 sm:px-6 lg:px-8"
      >
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-10 rounded-[28px] border border-white/10 bg-white/[0.04] px-7 py-10 sm:px-12 sm:py-14 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-300">
              For independent creators
            </p>

            <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
              Have something creative to share?
            </h2>

            <p className="mt-5 text-sm leading-7 text-slate-300 sm:text-base">
              Start your PixelMart journey, explore the creator experience,
              and take the first step toward sharing your digital work.
            </p>
          </div>

          <Link
            href="/register"
            className="inline-flex shrink-0 items-center justify-center gap-3 rounded-xl bg-teal-400 px-7 py-4 text-sm font-bold text-[#101b32] transition hover:bg-teal-300"
          >
            Join PixelMart <span>↗</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
