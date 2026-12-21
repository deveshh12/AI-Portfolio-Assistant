import { Link, Route, Routes } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bot } from 'lucide-react';

/** Minimal starter screen; portfolio details are loaded from the backend. */
export default function App() {
  return <main className="min-h-screen grid place-items-center px-6">
    <Routes><Route path="*" element={<motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="text-center">
      <Bot className="mx-auto mb-5" size={40} aria-hidden="true" />
      <p className="text-sm uppercase tracking-[0.25em] text-slate-500">AI Portfolio</p>
      <h1 className="mt-3 text-4xl font-semibold">Your portfolio starts here.</h1>
      <p className="mt-4 text-slate-600">Connect the frontend to your profile API to add your work.</p>
      <Link className="mt-6 inline-block underline" to="/">Home</Link>
    </motion.section>} /></Routes>
  </main>;
}
