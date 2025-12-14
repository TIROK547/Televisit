'use client';

import React from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import {
  Heart, Video, Clock, Shield, Star,
  CheckCircle, Zap, Award, TrendingUp,
  ArrowRight, Play, Sparkles, Users as UsersIcon, Brain
} from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';

const Home: React.FC = () => {
  const { t } = useTranslation();

  const features = [
    {
      icon: Video,
      title: t('home.features.videoCall'),
      description: t('home.features.videoCallDesc'),
      color: 'primary',
      gradient: 'from-blue-500 to-cyan-500'
    },
    {
      icon: Clock,
      title: t('home.features.available'),
      description: t('home.features.availableDesc'),
      color: 'purple',
      gradient: 'from-purple-500 to-pink-500'
    },
    {
      icon: Shield,
      title: t('home.features.secure'),
      description: t('home.features.secureDesc'),
      color: 'green',
      gradient: 'from-green-500 to-emerald-500'
    },
    {
      icon: Star,
      title: t('home.features.certified'),
      description: t('home.features.certifiedDesc'),
      color: 'amber',
      gradient: 'from-amber-500 to-orange-500'
    }
  ];

  const benefits = [
    t('home.benefits.booking'),
    t('home.benefits.prescription'),
    t('home.benefits.aiChecker'),
    t('home.benefits.records'),
    t('home.benefits.insurance'),
    t('home.benefits.pricing')
  ];

  const stats = [
    { value: '500+', label: t('home.stats.doctors'), icon: UsersIcon },
    { value: '50K+', label: t('home.stats.patients'), icon: Heart },
    { value: '4.9', label: t('home.stats.rating'), icon: Star },
    { value: '24/7', label: t('home.stats.support'), icon: Clock }
  ];

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-blue-50 via-white to-purple-50 overflow-hidden">
        {/* Decorative Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center px-4 py-2 bg-primary-50 border border-primary-200 rounded-full mb-6">
                <Sparkles className="h-4 w-4 text-primary-600 mr-2" />
                <span className="text-sm font-medium text-primary-700">{t('home.hero.trusted')}</span>
              </div>

              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-gray-900 leading-tight mb-6">
                {t('home.hero.title')}
                <span className="block bg-gradient-to-r from-primary-600 to-blue-600 bg-clip-text text-transparent">
                  {t('home.hero.titleHighlight')}
                </span>
              </h1>

              <p className="text-xl text-gray-600 mb-8 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                {t('home.hero.subtitle')}
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-12 flex-wrap">
                <Link
                  href="/ai-booking"
                  className="group bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold text-lg px-8 py-4 rounded-xl transition-all shadow-xl hover:shadow-2xl flex items-center justify-center"
                >
                  <Brain className="h-5 w-5 mr-2" />
                  AI Health Assistant
                  <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition" />
                </Link>
                <Link
                  href="/doctors"
                  className="group bg-gradient-to-r from-primary-600 to-blue-600 hover:from-primary-700 hover:to-blue-700 text-white font-semibold text-lg px-8 py-4 rounded-xl transition-all shadow-xl hover:shadow-2xl flex items-center justify-center"
                >
                  <Video className="h-5 w-5 mr-2" />
                  {t('home.hero.cta')}
                </Link>
                <Link
                  href="/emergency"
                  className="group bg-red-600 hover:bg-red-700 text-white font-semibold text-lg px-8 py-4 rounded-xl transition-all shadow-xl hover:shadow-2xl flex items-center justify-center border-2 border-red-700"
                >
                  <Zap className="h-5 w-5 mr-2" />
                  {t('home.hero.emergency')}
                </Link>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
                {stats.map((stat, index) => (
                  <div key={index} className="text-center lg:text-left">
                    <div className="flex items-center justify-center lg:justify-start mb-2">
                      <div className="bg-primary-100 p-2 rounded-lg">
                        <stat.icon className="h-5 w-5 text-primary-600" />
                      </div>
                    </div>
                    <div className="text-3xl font-bold bg-gradient-to-r from-primary-600 to-blue-600 bg-clip-text text-transparent">
                      {stat.value}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Content - Hero Image */}
            <div className="relative hidden lg:block">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-primary-600 to-blue-600 rounded-3xl transform rotate-3 opacity-10"></div>
                <div className="relative bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100">
                  <img
                    src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&auto=format&fit=crop"
                    alt="Doctor consultation"
                    className="w-full h-auto"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-primary-900/20 to-transparent"></div>
                </div>
              </div>

              {/* Floating Cards */}
              <div className="absolute -bottom-6 -left-6 bg-white rounded-2xl shadow-2xl p-6 border border-gray-100 max-w-xs animate-float">
                <div className="flex items-center space-x-4">
                  <div className="bg-gradient-to-br from-green-500 to-emerald-500 p-3 rounded-xl">
                    <Video className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <div className="text-sm text-gray-600">{t('home.hero.nextAvailable')}</div>
                    <div className="text-lg font-bold text-gray-900">{t('home.hero.in15Min')}</div>
                  </div>
                </div>
              </div>

              <div className="absolute -top-6 -right-6 bg-white rounded-2xl shadow-2xl p-4 border border-gray-100 animate-float animation-delay-2000">
                <div className="flex items-center space-x-3">
                  <div className="flex -space-x-2">
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full border-2 border-white"></div>
                    <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full border-2 border-white"></div>
                    <div className="w-8 h-8 bg-gradient-to-br from-amber-500 to-orange-500 rounded-full border-2 border-white"></div>
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-gray-900">{t('home.hero.doctorsOnline')}</div>
                    <div className="text-xs text-gray-600">{t('home.hero.onlineNow')}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center px-4 py-2 bg-primary-50 border border-primary-200 rounded-full mb-4">
              <Award className="h-4 w-4 text-primary-600 mr-2" />
              <span className="text-sm font-medium text-primary-700">{t('home.features.badge')}</span>
            </div>
            <h2 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4">
              {t('home.features.title')}
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              {t('home.features.subtitle')}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="group relative bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-100 hover:border-primary-200"
              >
                <div className={`bg-gradient-to-br ${feature.gradient} w-14 h-14 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-lg`}>
                  <feature.icon className="h-7 w-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed">{feature.description}</p>

                {/* Hover Accent */}
                <div className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-5 rounded-2xl transition-opacity`}></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-24 bg-gradient-to-br from-gray-50 to-blue-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center px-4 py-2 bg-primary-50 border border-primary-200 rounded-full mb-6">
                <TrendingUp className="h-4 w-4 text-primary-600 mr-2" />
                <span className="text-sm font-medium text-primary-700">{t('home.benefits.badge')}</span>
              </div>
              <h2 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-6">
                {t('home.benefits.title')}
              </h2>
              <p className="text-lg text-gray-600 mb-8">
                {t('home.benefits.subtitle')}
              </p>

              <div className="grid sm:grid-cols-2 gap-4">
                {benefits.map((benefit, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <div className="bg-gradient-to-br from-green-500 to-emerald-500 rounded-full p-1 flex-shrink-0">
                      <CheckCircle className="h-5 w-5 text-white" />
                    </div>
                    <span className="text-gray-700 font-medium">{benefit}</span>
                  </div>
                ))}
              </div>

              <Link
                href="/doctors"
                className="inline-flex items-center mt-8 text-primary-600 hover:text-primary-700 font-semibold group"
              >
                {t('home.benefits.explore')}
                <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition" />
              </Link>
            </div>

            <div className="relative">
              <div className="bg-white rounded-3xl shadow-2xl p-8 border border-gray-100">
                <div className="aspect-square bg-gradient-to-br from-primary-100 to-blue-100 rounded-2xl flex items-center justify-center">
                  <Play className="h-20 w-20 text-primary-600" />
                </div>
                <div className="mt-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">See How It Works</h3>
                  <p className="text-gray-600">Watch a quick demo of our platform in action</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center px-4 py-2 bg-primary-50 border border-primary-200 rounded-full mb-4">
              <Zap className="h-4 w-4 text-primary-600 mr-2" />
              <span className="text-sm font-medium text-primary-700">Simple Process</span>
            </div>
            <h2 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4">
              Get Started in
              <span className="block text-primary-600">3 Easy Steps</span>
            </h2>
            <p className="text-xl text-gray-600">
              Start your healthcare journey in minutes
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Connection Lines */}
            <div className="hidden md:block absolute top-16 left-1/4 right-1/4 h-0.5 bg-gradient-to-r from-primary-300 via-blue-300 to-purple-300"></div>

            {/* Step 1 */}
            <div className="relative">
              <div className="bg-white rounded-2xl shadow-xl p-8 border-2 border-primary-200 hover:shadow-2xl transition-shadow">
                <div className="bg-gradient-to-br from-primary-600 to-blue-600 text-white w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold mb-6 shadow-lg">
                  1
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">Create Account</h3>
                <p className="text-gray-600 leading-relaxed">
                  Sign up in 30 seconds and verify your identity securely
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="relative">
              <div className="bg-white rounded-2xl shadow-xl p-8 border-2 border-blue-200 hover:shadow-2xl transition-shadow">
                <div className="bg-gradient-to-br from-blue-600 to-cyan-600 text-white w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold mb-6 shadow-lg">
                  2
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">Find Your Doctor</h3>
                <p className="text-gray-600 leading-relaxed">
                  Browse specialists, read reviews, and choose the perfect match
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="relative">
              <div className="bg-white rounded-2xl shadow-xl p-8 border-2 border-purple-200 hover:shadow-2xl transition-shadow">
                <div className="bg-gradient-to-br from-purple-600 to-pink-600 text-white w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold mb-6 shadow-lg">
                  3
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">Get Care</h3>
                <p className="text-gray-600 leading-relaxed">
                  Connect instantly via HD video or schedule your preferred time
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-24 bg-gradient-to-br from-primary-600 via-blue-600 to-purple-600 overflow-hidden">
        {/* Decorative Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-0 w-96 h-96 bg-white/10 rounded-full filter blur-3xl"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-white/10 rounded-full filter blur-3xl"></div>
        </div>

        <div className="relative max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl sm:text-5xl font-bold text-white mb-6">
            Ready to Transform Your
            <span className="block">Healthcare Experience?</span>
          </h2>
          <p className="text-xl text-blue-100 mb-10 max-w-2xl mx-auto">
            Join thousands of satisfied patients who trust TeleVisit for their medical needs
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/register"
              className="group bg-white text-primary-600 hover:bg-gray-50 font-bold px-10 py-5 rounded-xl transition-all shadow-2xl hover:shadow-3xl flex items-center justify-center"
            >
              Create Free Account
              <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition" />
            </Link>
            <Link
              href="/doctors"
              className="group bg-white/10 backdrop-blur-sm hover:bg-white/20 text-white border-2 border-white font-bold px-10 py-5 rounded-xl transition-all flex items-center justify-center"
            >
              Browse Doctors
              <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition" />
            </Link>
          </div>
        </div>
      </section>

      <style>{`
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animate-float {
          animation: float 3s ease-in-out infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>

      <Footer />
    </div>
  );
};

export default Home;
