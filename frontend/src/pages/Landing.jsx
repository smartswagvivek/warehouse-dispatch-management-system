import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Truck,
  BarChart3,
  FileText,
  Shield,
  Zap,
  ArrowRight,
  Globe,
} from 'lucide-react';
import { Component as InteractiveGlobe } from '@/components/ui/interactive-globe';
import BrandLockup from '@/components/brand/BrandLockup';

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0 },
};

const Landing = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: Truck,
      title: 'Dispatch Management',
      description:
        'Create, track, and manage all your dispatches in one place with real-time updates.',
    },
    {
      icon: FileText,
      title: 'PDF Invoicing',
      description:
        'Generate professional invoices, shipping labels, and packing lists instantly.',
    },
    {
      icon: BarChart3,
      title: 'Analytics Dashboard',
      description:
        'Visual insights with weekly dispatch volumes and transport mode distribution charts.',
    },
    {
      icon: Shield,
      title: 'Secure Authentication',
      description:
        'JWT-based security ensuring your data is protected at all times.',
    },
    {
      icon: Zap,
      title: 'Real-time Updates',
      description:
        'Instant UI updates without page refreshes for seamless user experience.',
    },
    {
      icon: Globe,
      title: 'Export to CSV',
      description:
        'Export your dispatch data to Excel-compatible CSV files instantly.',
    },
  ];

  const stats = [
    { value: '10K+', label: 'Dispatches Processed' },
    { value: '500+', label: 'Happy Clients' },
    { value: '99.9%', label: 'Uptime' },
    { value: '24/7', label: 'Support' },
  ];

  const gallery = [
    {
      title: 'Warehouse Floor',
      image:
        'https://www.cpcfloorcoatings.com/wp-content/uploads/2021/03/warehouse-intro.jpg',
    },
    {
      title: 'Fleet Dispatch',
      image:
        'https://www.shutterstock.com/image-photo/bearded-truck-driver-vest-cap-600nw-2705771987.jpg',
    },
    {
      title: 'Inventory Routing',
      image:
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRUR1zM35wqhJxuPTLV_fWnWd7oHN6ZtCU3Bg&s',
    },
  ];

  return (
    <div className="min-h-screen bg-slate-900">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-slate-800 bg-slate-900/80 backdrop-blur-lg">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <BrandLockup compact subtitle={false} />
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/login')}
                className="text-slate-300 transition-colors hover:text-white"
              >
                Sign In
              </button>
              <button
                onClick={() => navigate('/login')}
                className="rounded-lg bg-gradient-to-r from-blue-500 to-purple-600 px-4 py-2 font-medium text-white transition-opacity hover:opacity-90"
              >
                Get Started
              </button>
            </div>
          </div>
        </div>
      </nav>

      <section className="relative overflow-hidden pb-20 pt-32">
        <div className="absolute inset-0 bg-slate-900">
          <div className="absolute top-20 left-10 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="absolute bottom-20 right-10 h-96 w-96 rounded-full bg-purple-500/20 blur-3xl" />
          <div className="absolute top-1/2 left-1/2 h-[800px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-blue-600/10 to-purple-600/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-start">
            <div className="text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <span className="mb-6 inline-block rounded-full border border-blue-500/30 bg-blue-500/20 px-4 py-1.5 text-sm font-medium text-blue-400">
                Enterprise Dispatch Management
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="mb-6 text-5xl font-bold leading-tight text-white md:text-7xl"
            >
              Streamline Your
              <span className="block bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                Warehouse Operations
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mx-auto mb-10 max-w-2xl text-xl text-slate-400"
            >
              The complete solution for managing dispatches, tracking shipments, and
              generating invoices. Built for modern logistics teams.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col items-center justify-center gap-4 sm:flex-row lg:justify-start"
            >
              <button
                onClick={() => navigate('/login')}
                className="group flex items-center space-x-2 rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 px-8 py-4 text-lg font-semibold text-white transition-all hover:opacity-90"
              >
                <span>Start Free Trial</span>
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                onClick={() => navigate('/login')}
                className="rounded-xl border border-slate-700 bg-slate-800 px-8 py-4 text-lg font-semibold text-white transition-all hover:bg-slate-700"
              >
                View Demo
              </button>
            </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="mx-auto lg:mx-0"
            >
              <div className="relative overflow-hidden rounded-2xl border border-slate-700 shadow-2xl">
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-purple-500/10" />
                <div className="relative flex h-[320px] w-[320px] items-center justify-center bg-slate-900/70 p-4 md:h-[360px] md:w-[360px]">
                  <div className="absolute top-4 left-4 rounded-full border border-slate-600 bg-slate-900/80 px-3 py-1 text-xs text-slate-300">
                    Drag to rotate earth
                  </div>
                  <InteractiveGlobe size={300} />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-3">
            {gallery.map((item, index) => (
              <motion.article
                key={item.title}
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                transition={{ duration: 0.55, delay: index * 0.08, ease: 'easeOut' }}
                viewport={{ once: false, amount: 0.3 }}
                className="group relative overflow-hidden rounded-2xl border border-slate-700"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-52 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                <div className="absolute top-3 left-3 rounded-lg bg-slate-900/80 p-1.5">
                  <BrandLockup compact subtitle={false} className="[&>span]:hidden" />
                </div>
                <p className="absolute bottom-3 left-3 text-sm font-semibold text-white">{item.title}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-slate-800/50 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                transition={{ duration: 0.55, delay: index * 0.08, ease: 'easeOut' }}
                viewport={{ once: false, amount: 0.35 }}
                className="text-center"
              >
                <div className="mb-2 text-4xl font-bold text-white">{stat.value}</div>
                <div className="text-slate-400">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-4xl font-bold text-white">Everything You Need</h2>
            <p className="mx-auto max-w-2xl text-xl text-slate-400">
              Powerful features designed to streamline your warehouse dispatch operations
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                variants={fadeUp}
                initial="hidden"
                whileInView="show"
                transition={{ duration: 0.6, delay: index * 0.08, ease: 'easeOut' }}
                viewport={{ once: false, amount: 0.25 }}
                className="rounded-2xl border border-slate-700 bg-slate-800/50 p-6 transition-colors hover:border-blue-500/50"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-purple-600">
                  <feature.icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="mb-2 text-xl font-semibold text-white">{feature.title}</h3>
                <p className="text-slate-400">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            transition={{ duration: 0.65, ease: 'easeOut' }}
            viewport={{ once: false, amount: 0.3 }}
            className="rounded-3xl bg-gradient-to-br from-blue-600 to-purple-700 p-12 text-center"
          >
            <h2 className="mb-4 text-4xl font-bold text-white">Ready to Get Started?</h2>
            <p className="mx-auto mb-8 max-w-2xl text-xl text-blue-100">
              Join thousands of businesses already using SwiftDispatch
              to manage their dispatch operations.
            </p>
            <button
              onClick={() => navigate('/login')}
              className="inline-flex items-center space-x-2 rounded-xl bg-white px-8 py-4 text-lg font-semibold text-blue-600 transition-colors hover:bg-blue-50"
            >
              <span>Start Your Free Trial</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          </motion.div>
        </div>
      </section>

      <footer className="border-t border-slate-800 bg-slate-900 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between md:flex-row">
            <div className="mb-4 flex items-center space-x-3 md:mb-0">
              <BrandLockup compact subtitle={false} />
            </div>
            <div className="flex items-center space-x-6 text-slate-400">
              <span>Copyright 2026 SwiftDispatch. All rights reserved.</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
