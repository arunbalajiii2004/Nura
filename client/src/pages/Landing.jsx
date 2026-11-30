import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useInView, useScroll, useTransform } from 'framer-motion'
import { quoteOfTheDay } from '../quotes'
import { useAuth } from '../auth'

const EASE = [0.22, 1, 0.36, 1]
const TRAITS = ['Openness', 'Conscientiousness', 'Extraversion', 'Agreeableness', 'Neuroticism']
const STEPS = [
  {
    title: 'Five traits, not a label',
    body: 'The Big Five describes personality along five dimensions. You are not a type. You are a position on each one.',
    values: [50, 50, 50, 50, 50],
  },
  {
    title: 'It asks fewer questions',
    body: 'Instead of a fixed list, the model picks each next question from your earlier answers. Most people finish in about ten.',
    values: [62, 40, 55, 70, 48],
  },
  {
    title: 'It knows when it is sure',
    body: 'Nura tracks how confident it is about each trait and stops asking once the estimate is steady.',
    values: [66, 38, 58, 72, 45],
  },
  {
    title: 'You see why',
    body: 'Your results show which answers pushed each trait up or down, so the numbers are never a mystery.',
    values: [68, 35, 60, 74, 44],
  },
]

function Reveal({ children, className }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-12%' }}
      transition={{ duration: 0.9, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}

function Hero() {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '16%'])
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.04, 1.18])
  const textY = useTransform(scrollYProgress, [0, 1], ['0%', '-10%'])
  const textOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0])
  const { user } = useAuth()
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <section className="hero" ref={ref}>
      <motion.div className="hero-bg" style={{ y: bgY, scale: bgScale }} />
      <div className="hero-veil" />
      <motion.div className="hero-content" style={{ y: textY, opacity: textOpacity }}>
        <motion.blockquote
          initial={{ opacity: 0, y: 24, filter: 'blur(10px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 1.3, ease: EASE }}
        >
          {quoteOfTheDay()}
        </motion.blockquote>
        <motion.p className="hero-date" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7, duration: 1 }}>
          Thought for {today}
        </motion.p>
        <motion.div className="hero-actions" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.9, ease: EASE }}>
          <Link to={user ? '/journal' : '/signup'} className="btn btn-primary">{user ? 'Open your journal' : 'Get started'}</Link>
          <a href="#how" className="btn btn-ghost">See how it works</a>
        </motion.div>
      </motion.div>
    </section>
  )
}

function Step({ index, active, title, body, onActive }) {
  const ref = useRef(null)
  const inView = useInView(ref, { margin: '-45% 0px -45% 0px' })
  useEffect(() => { if (inView) onActive(index) }, [inView, index, onActive])
  return (
    <div ref={ref} className={'step' + (active === index ? ' on' : '')}>
      <h3>{title}</h3>
      <p>{body}</p>
    </div>
  )
}

function Model() {
  const [active, setActive] = useState(0)
  return (
    <section id="how" className="section">
      <div className="wrap model-grid">
        <div className="model-panel glass" aria-hidden="true">
          {TRAITS.map((t, i) => (
            <div className="bar-row" key={t}>
              <span>{t}</span>
              <div className="bar"><div className="bar-fill" style={{ width: STEPS[active].values[i] + '%' }} /></div>
            </div>
          ))}
          <p className="caption">Example profile, for illustration.</p>
        </div>
        <div>
          {STEPS.map((s, i) => (
            <Step key={s.title} index={i} active={active} onActive={setActive} title={s.title} body={s.body} />
          ))}
        </div>
      </div>
    </section>
  )
}

export default function Landing() {
  const { user } = useAuth()
  return (
    <main>
      <Hero />

      <section className="section center">
        <Reveal className="wrap narrow">
          <h2>A journal that also helps you understand yourself.</h2>
          <p>
            Write privately about your day. Take a short personality quiz when you are curious. Nura connects the two, so what you write and what you learn about yourself live in one place.
          </p>
        </Reveal>
      </section>

      <Model />

      <section className="section">
        <Reveal className="wrap narrow center">
          <h2>You decide what describes you.</h2>
          <p>
            Take the quiz as many times as you like. When a result feels like you, submit it. That result places you with others who share your profile and drives your Insights.
          </p>
        </Reveal>
      </section>

      <section id="journal" className="section">
        <div className="wrap split">
          <Reveal>
            <h2>Private by design.</h2>
            <p>
              Your entries are yours alone. Nobody can read them, including the people who run Nura. Add a mood and a photo to any entry, and come back to see how things change.
            </p>
          </Reveal>
          <Reveal>
            <div className="journal-stage">
              <div className="entry glass" aria-hidden="true">
              <div className="chips">
                <span className="chip on">Calm</span>
                <span className="chip">Tired</span>
                <span className="chip">Hopeful</span>
              </div>
              <p>Walked home the long way today. Noticed I felt lighter than I expected.</p>
              <div className="thumb" />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section center">
        <Reveal className="wrap narrow">
          <h2>Start with one honest entry.</h2>
          <div className="cta-row"><Link to={user ? '/journal' : '/signup'} className="btn btn-primary">{user ? 'Write an entry' : 'Create your account'}</Link></div>
        </Reveal>
      </section>

      <footer className="footer">
        <p>
          Nura is a tool for self-reflection. It is not a medical or clinical assessment and does not replace professional support. If you are struggling, please reach out to a qualified professional.
        </p>
      </footer>
    </main>
  )
}
