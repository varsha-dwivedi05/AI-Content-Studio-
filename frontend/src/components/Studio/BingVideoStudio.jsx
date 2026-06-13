import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { SparklesIcon, ClockIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import Button from '../UI/Button';
import Card from '../UI/Card';

const BingStudio = () => {
  const [prompt, setPrompt] = useState('');
  const [priority, setPriority] = useState('fast');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [duration, setDuration] = useState(8);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [boostsRemaining, setBoostsRemaining] = useState(9); // From your screenshot

  // Simulated boost credits (in real app, fetch from backend)
  const boostsTotal = 15; // Bing gives 15 daily boosts [citation:1]

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error('Please describe the video you want to create');
      return;
    }

    if (priority === 'fast' && boostsRemaining <= 0) {
      toast.error('No fast generations remaining. Use normal mode or wait for refresh.');
      return;
    }

    setGenerating(true);
    setProgress(0);
    
    // Simulate progress
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 10;
      });
    }, priority === 'fast' ? 500 : 2000);

    try {
      // Simulate API call
      setTimeout(() => {
        setResult({
          url: '/api/bing/video/sample',
          duration: duration,
          format: aspectRatio
        });
        
        if (priority === 'fast') {
          setBoostsRemaining(prev => prev - 1);
        }
        
        toast.success('Video generated successfully!');
        setGenerating(false);
        clearInterval(interval);
        setProgress(100);
      }, priority === 'fast' ? 5000 : 15000); // Fast: 5s, Normal: 15s
      
    } catch (error) {
      toast.error('Generation failed');
      setGenerating(false);
      clearInterval(interval);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Boost Counter - Like your screenshot */}
      <div className="flex justify-between items-center bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-4">
        <div>
          <h3 className="text-white font-semibold flex items-center">
            <SparklesIcon className="h-5 w-5 mr-2" />
            Bing AI Creator
          </h3>
          <p className="text-blue-100 text-sm mt-1">Powered by Microsoft Sora 2 & DALL-E 3</p>
        </div>
        <div className="bg-white/20 rounded-lg px-4 py-2 text-center">
          <div className="text-2xl font-bold text-white">{boostsRemaining}</div>
          <div className="text-xs text-blue-200">Fast Remaining</div>
          <div className="text-xs text-blue-200">of {boostsTotal} daily</div>
        </div>
      </div>

      {/* Prompt Input - Like your screenshot */}
      <Card className="p-6">
        <label className="block text-white mb-2 font-medium">
          Describe the video you want to create, including key details like the subject, background, or style!
        </label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="A serene mountain landscape with a flowing river, golden hour lighting, cinematic style..."
          rows={4}
          className="input-field w-full resize-none"
          disabled={generating}
        />
      </Card>

      {/* Options Row - Like your screenshot */}
      <div className="grid grid-cols-3 gap-4">
        {/* Priority/Fast Mode */}
        <Card className="p-4">
          <label className="block text-gray-400 text-sm mb-2">Priority</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white"
            disabled={generating}
          >
            <option value="fast">Fast ({boostsRemaining} free remaining)</option>
            <option value="normal">Normal (unlimited, slower)</option>
          </select>
        </Card>

        {/* Aspect Ratio */}
        <Card className="p-4">
          <label className="block text-gray-400 text-sm mb-2">Aspect Ratio</label>
          <select
            value={aspectRatio}
            onChange={(e) => setAspectRatio(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white"
            disabled={generating}
          >
            <option value="16:9">16:9 (Widescreen)</option>
            <option value="9:16">9:16 (Vertical/Stories)</option>
            <option value="1:1">1:1 (Square)</option>
          </select>
        </Card>

        {/* Duration */}
        <Card className="p-4">
          <label className="block text-gray-400 text-sm mb-2">Duration</label>
          <select
            value={duration}
            onChange={(e) => setDuration(parseInt(e.target.value))}
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white"
            disabled={generating}
          >
            <option value="5">5 seconds</option>
            <option value="8">8 seconds</option>
            <option value="10">10 seconds</option>
            <option value="15">15 seconds</option>
          </select>
        </Card>
      </div>

      {/* Generate Button */}
      <Button
        onClick={handleGenerate}
        disabled={generating}
        loading={generating}
        size="lg"
        icon={SparklesIcon}
        className="w-full"
      >
        {generating ? 'Generating...' : 'Generate'}
      </Button>

      {/* Progress & Status - Like your screenshot */}
      {generating && (
        <Card className="p-6 text-center">
          <div className="mb-4">
            <ClockIcon className="h-12 w-12 mx-auto text-primary-400 animate-spin-slow" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">
            Your video's in the works...
          </h3>
          <p className="text-gray-400 mb-4">
            It will be ready in a few minutes. Feel free to explore and get inspired while you wait!
          </p>
          
          {/* Progress Bar */}
          <div className="h-2 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
            />
          </div>
          <p className="text-sm text-gray-500 mt-2">{progress}% complete</p>
        </Card>
      )}

      {/* Result Display */}
      {result && !generating && (
        <Card className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-white">Generated Video</h3>
            <Button variant="secondary" size="sm" icon={ArrowDownTrayIcon}>
              Download
            </Button>
          </div>
          <div className="bg-dark-300 rounded-lg p-8 text-center">
            <div className={`text-6xl mb-4 ${aspectRatio === '9:16' ? 'rotate-90' : ''}`}>
              🎬
            </div>
            <p className="text-gray-300">Your {duration}s video is ready!</p>
            <p className="text-sm text-gray-500 mt-2">Format: {aspectRatio}</p>
          </div>
        </Card>
      )}
    </div>
  );
};

export default BingStudio;