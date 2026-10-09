Framer Motion ရဲ့ scroll & transition animation patterns တွေကို research လုပ်ထားတဲ့ result ပါ။ 2026 မှာ package က `motion` (import from `motion/react`) အောက်ကို unify လုပ်ပြီး `framer-motion` legacy import ကိုလည်း ဆက်သုံးလို့ရပါသေးတယ်။

## 1. Scroll-triggered animations (element ဝင်လာရင် fire)

အလွယ်ဆုံးနဲ့ performant ဆုံးနည်းက **`whileInView`**:

```tsx
<motion.div
  initial={{ opacity: 0, y: 40 }}
  whileInView={{ opacity: 1, y: 0 }}
  viewport={{ once: true, margin: "-100px" }}
  transition={{ duration: 0.6, ease: "easeOut" }}
>
  {children}
</motion.div>
```

- `once: true` — တစ်ခါပဲ animate ဖို့ (scroll up/down ထပ်ခါခါ မဖြစ်အောင်)
- `margin: "-100px"` — viewport boundary ကို adjust လုပ်ပြီး trigger point ကို early/late ချိန်ညှိနိုင်

Imperative control လိုချင်ရင် `useInView` + `useAnimation` သုံးနိုင်ပါတယ် (staggered sequence တွေအတွက် ပိုအဆင်ပြေ):

```tsx
const ref = useRef(null);
const isInView = useInView(ref, { once: true, margin: "-100px" });
const controls = useAnimation();

useEffect(() => {
  if (isInView) controls.start("visible");
}, [isInView]);
```

## 2. Scroll-linked animations (scroll position နဲ့ mathematically tie)

Progress bar, parallax, scale-on-scroll စတာတွေအတွက် **`useScroll` + `useTransform`**:

```tsx
const ref = useRef<HTMLDivElement>(null);
const { scrollYProgress } = useScroll({
  target: ref,
  offset: ["start end", "end start"],
});

const opacity = useTransform(scrollYProgress, [0, 0.3, 0.7, 1], [0, 1, 1, 0]);
const scale = useTransform(scrollYProgress, [0, 0.3], [0.8, 1]);

return <motion.div ref={ref} style={{ opacity, scale }}>{children}</motion.div>;
```

Framer Motion scroll-linked animation တွေအတွက် useScroll ကို useTransform နဲ့တွဲသုံးပြီး scroll progress ကို scaleX, y, clipPath စတဲ့ CSS property တွေဆီ map လုပ်ရပါတယ်။ Reading-progress bar လိုမျိုးအတွက် `scrollYProgress` ကို top-level page scroll (`target` မထည့်ဘဲ) နဲ့ တိုက်ရိုက်သုံးလို့ရပါတယ်။

## 3. UI/UX အတွက် သင့်တော်တဲ့ effect pattern အချို့

| Effect | Hook | သုံးရမည့်နေရာ |
|---|---|---|
| Fade + slide up reveal | `whileInView` | Section, card, text block |
| Stagger children reveal | `variants` + `staggerChildren` | List, grid items |
| Sticky/pinned scale card stack | `useScroll(target)` + `useTransform` | Feature showcase, storytelling |
| Horizontal scroll gallery | `useScroll` → `x` transform | Portfolio gallery |
| Reading progress bar | `useScroll` (page-level) `scrollYProgress` | Blog/article top bar |
| Parallax background | `useTransform(scrollYProgress, [0,1], [0,-200])` | Hero section |
| Page transitions | `AnimatePresence` + `mode="wait"` | Route change (Next.js App Router) |

Stagger example (card list):
```tsx
const container = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.12 } },
};
const item = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

<motion.div variants={container} initial="hidden" whileInView="visible" viewport={{ once: true }}>
  {items.map((it) => (
    <motion.div key={it.id} variants={item}>{it.content}</motion.div>
  ))}
</motion.div>
```

## 4. Next.js App Router page transition

```tsx
<AnimatePresence mode="wait">
  <motion.div
    key={pathname}
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -8 }}
    transition={{ duration: 0.25, ease: "easeInOut" }}
  >
    {children}
  </motion.div>
</AnimatePresence>
```

## Performance / practical အကြံပြုချက်

- Layout-affecting property (`width`, `top`, `left`) မသုံးဘဲ `transform`/`opacity` ပဲ animate လုပ်ပါ — GPU-accelerated ဖြစ်ပြီး smooth ဖြစ်ပါတယ်.
- Heavy video/image component တွေအတွက် `useInView` နဲ့ conditional render လုပ်ရင် viewport ထဲမရှိတဲ့ media ကို decode မလုပ်စေဘဲ CPU cycles ချွေတာနိုင်ပါတယ်.
- Simple visibility check တွေအတွက်ကတော့ `whileInView`/`useInView` က `useScroll`+`useTransform` ထက် ပိုရိုးရှင်းပြီး performant ပါတယ် — scroll-linked math မလိုအပ်ရင် အလွယ်ကနေစပါ.
- `prefers-reduced-motion` ကို respect လုပ်ဖို့ `useReducedMotion()` hook သုံးထားရင် accessibility ပိုကောင်းပါတယ်.

Next.js project ထဲမှာ တကယ်ကျင့်သုံးမယ့် specific section (hero parallax, testimonial stagger, card stack စသည်) ရှိရင် ပြောပြပါ — code ပြည့်ပြည့်စုံစုံ ရေးပေးနိုင်ပါတယ်။