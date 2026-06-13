import React, { useEffect, useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  SparklesIcon, 
  ArrowRightIcon, 
  DocumentTextIcon, 
  PhotoIcon, 
  VideoCameraIcon,
  StarIcon,
  UsersIcon,
  ClockIcon,
  GlobeAltIcon
} from '@heroicons/react/24/outline';
import { TypeAnimation } from 'react-type-animation';
import { useInView } from 'react-intersection-observer';
import Tilt from 'react-parallax-tilt';
import Button from '../components/UI/Button';
import Card from '../components/UI/Card';

const Dashboard = () => {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  const heroOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 0.5], [1, 0.8]);
  const [featuresRef, featuresInView] = useInView({ threshold: 0.2 });
  const [statsRef, statsInView] = useInView({ threshold: 0.2 });

  const features = [
    {
      icon: DocumentTextIcon,
      title: 'Text Generation',
      description: 'Generate articles, stories, poems, and code with GPT-4 AI',
      gradient: 'from-blue-500 to-cyan-500',
      stats: '50+ templates',
      delay: 0.2
    },
    {
      icon: PhotoIcon,
      title: 'Image Creation',
      description: 'Create stunning AI images from text using Stable Diffusion & FLUX',
      gradient: 'from-green-500 to-emerald-500',
      stats: '4K resolution',
      delay: 0.4
    },
    {
      icon: VideoCameraIcon,
      title: 'Video Generation',
      description: 'Generate short video clips with Kling AI and RunwayML',
      gradient: 'from-purple-500 to-pink-500',
      stats: '5-10 seconds',
      delay: 0.6
    }
  ];

  const stats = [
    { icon: UsersIcon, value: '10K+', label: 'Active Users', color: 'blue' },
    { icon: ClockIcon, value: '5M+', label: 'Generations', color: 'green' },
    { icon: StarIcon, value: '4.9', label: 'User Rating', color: 'yellow' },
    { icon: GlobeAltIcon, value: '50+', label: 'Countries', color: 'purple' },
  ];

  const testimonials = [
    {
      name: 'Sarah Johnson',
      role: 'Content Creator',
      content: 'This AI studio transformed how I create content. The quality is incredible!',
      avatar: '👩‍💻',
      rating: 5
    },
    {
      name: 'Mike Chen',
      role: 'Developer',
      content: 'Best AI tool I\'ve used. The video generation is mind-blowing!',
      avatar: '👨‍💻',
      rating: 5
    },
    {
      name: 'Emma Wilson',
      role: 'Artist',
      content: 'The image generation is so realistic. It\'s my go-to tool now.',
      avatar: '🎨',
      rating: 5
    }
  ];

  return (
    <div ref={containerRef} className="min-h-screen bg-dark-500">
      {/* Hero Section */}
      <motion.div 
        style={{ opacity: heroOpacity, scale: heroScale }}
        className="relative min-h-screen flex items-center justify-center overflow-hidden"
      >
        {/* Animated Background */}
        <div className="absolute inset-0">
          <div className="absolute top-20 left-10 w-72 h-72 bg-primary-500/30 rounded-full filter blur-3xl animate-blob" />
          <div className="absolute top-40 right-10 w-80 h-80 bg-pink-500/30 rounded-full filter blur-3xl animate-blob animation-delay-2000" />
          <div className="absolute bottom-20 left-1/3 w-96 h-96 bg-purple-500/30 rounded-full filter blur-3xl animate-blob animation-delay-4000" />
        </div>

        {/* Floating Elements */}
        <motion.div
          animate={{ y: [0, -20, 0] }}
          transition={{ duration: 5, repeat: Infinity }}
          className="absolute top-20 left-20 text-6xl opacity-20"
        >
          ✨
        </motion.div>
        <motion.div
          animate={{ y: [0, 20, 0] }}
          transition={{ duration: 7, repeat: Infinity }}
          className="absolute bottom-20 right-20 text-6xl opacity-20"
        >
          🚀
        </motion.div>

        {/* Main Content */}
        <div className="relative z-10 text-center px-4 max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="mb-8"
          >
            <span className="px-4 py-2 bg-primary-500/20 rounded-full text-primary-400 text-sm font-semibold">
              🚀 Welcome to the Future of Content Creation
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-6xl md:text-8xl font-bold mb-6"
          >
            <span className="gradient-text">AI Content</span>
            <br />
            <span className="gradient-text-slow">Studio</span>
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-xl md:text-2xl text-gray-400 mb-12 h-20"
          >
            <TypeAnimation
              sequence={[
                'Generate amazing content with AI',
                2000,
                'Create stunning images from text',
                2000,
                'Generate videos from your ideas',
                2000,
                'Write stories, articles, and code',
                2000,
              ]}
              wrapper="span"
              speed={50}
              repeat={Infinity}
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Button
              size="lg"
              onClick={() => navigate('/login')}
              icon={SparklesIcon}
              className="text-lg px-8 py-4 min-w-[200px]"
            >
              Start Creating
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                document.getElementById('features').scrollIntoView({ behavior: 'smooth' });
              }}
              className="text-lg px-8 py-4 min-w-[200px]"
            >
              Learn More
            </Button>
          </motion.div>

          {/* Floating Cards Preview */}
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
            className="absolute -bottom-20 left-1/2 transform -translate-x-1/2 w-full max-w-4xl"
          >
            <div className="flex justify-center gap-4">
              {['📝', '🎨', '🎬'].map((emoji, i) => (
                <div key={i} className="glass-card p-4 text-4xl">
                  {emoji}
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Scroll Indicator */}
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="absolute bottom-10 left-1/2 transform -translate-x-1/2 cursor-pointer"
          onClick={() => document.getElementById('features').scrollIntoView({ behavior: 'smooth' })}
        >
          <div className="w-6 h-10 border-2 border-white/30 rounded-full flex justify-center">
            <div className="w-1 h-3 bg-white/50 rounded-full mt-2" />
          </div>
        </motion.div>
      </motion.div>

      {/* Stats Section */}
      <motion.div
        ref={statsRef}
        initial={{ opacity: 0 }}
        animate={statsInView ? { opacity: 1 } : {}}
        transition={{ duration: 0.8 }}
        className="relative z-10 py-20 px-4"
      >
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={statsInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="text-center"
              >
                <div className={`inline-block p-4 bg-${stat.color}-500/20 rounded-2xl mb-4`}>
                  <stat.icon className={`h-8 w-8 text-${stat.color}-400`} />
                </div>
                <div className="text-3xl font-bold text-white mb-2">{stat.value}</div>
                <div className="text-gray-400">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Features Section */}
      <div id="features" ref={featuresRef} className="relative z-10 py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={featuresInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              <span className="gradient-text">Powerful Features</span>
            </h2>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto">
              Everything you need to create amazing content with AI
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={featuresInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: feature.delay }}
              >
                <Tilt tiltMaxAngleX={5} tiltMaxAngleY={5} perspective={1000}>
                  <Card hover gradient glow className="p-8 text-center group">
                    <div className={`inline-block p-4 bg-gradient-to-r ${feature.gradient} rounded-2xl mb-6 group-hover:scale-110 transition-transform`}>
                      <feature.icon className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-2xl font-semibold text-white mb-3">
                      {feature.title}
                    </h3>
                    <p className="text-gray-400 mb-4">
                      {feature.description}
                    </p>
                    <div className="text-sm text-primary-400 font-semibold">
                      {feature.stats}
                    </div>
                  </Card>
                </Tilt>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Testimonials Section */}
      <div className="relative z-10 py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              <span className="gradient-text">What Our Users Say</span>
            </h2>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto">
              Join thousands of satisfied creators
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <Card className="p-6">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-r from-primary-500 to-pink-500 flex items-center justify-center text-2xl">
                      {testimonial.avatar}
                    </div>
                    <div>
                      <h4 className="font-semibold text-white">{testimonial.name}</h4>
                      <p className="text-sm text-gray-400">{testimonial.role}</p>
                    </div>
                  </div>
                  <p className="text-gray-300 mb-4">"{testimonial.content}"</p>
                  <div className="flex text-yellow-400">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <StarIcon key={i} className="h-5 w-5 fill-current" />
                    ))}
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        whileInView={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 py-20 px-4"
      >
        <div className="max-w-4xl mx-auto text-center">
          <Card gradient glow className="p-12">
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Ready to Create <span className="gradient-text">Amazing Content?</span>
            </h2>
            <p className="text-xl text-gray-400 mb-8">
              Join thousands of creators using AI to bring their ideas to life
            </p>
            <Button
              size="lg"
              onClick={() => navigate('/login')}
              icon={SparklesIcon}
              className="text-lg px-8 py-4"
            >
              Get Started Now
            </Button>
          </Card>
        </div>
      </motion.div>
    </div>
  );
};

export default Dashboard;