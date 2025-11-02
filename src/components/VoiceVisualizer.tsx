import { motion } from "framer-motion";

interface VoiceVisualizerProps {
  isListening: boolean;
  isSpeaking: boolean;
}

const VoiceVisualizer = ({ isListening, isSpeaking }: VoiceVisualizerProps) => {
  const isActive = isListening || isSpeaking;
  
  return (
    <div className="relative flex items-center justify-center w-64 h-64">
      {/* Outer glow ring */}
      <motion.div
        className="absolute inset-0 rounded-full border-2 border-primary"
        style={{
          boxShadow: isActive ? '0 0 40px hsl(var(--nova-cyan) / 0.6)' : '0 0 20px hsl(var(--nova-cyan) / 0.3)'
        }}
        animate={{
          scale: isActive ? [1, 1.1, 1] : 1,
          opacity: isActive ? [0.5, 1, 0.5] : 0.3,
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      
      {/* Middle ring */}
      <motion.div
        className="absolute inset-8 rounded-full border border-primary/50"
        animate={{
          scale: isActive ? [1, 1.05, 1] : 1,
          opacity: isActive ? [0.3, 0.7, 0.3] : 0.2,
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.2
        }}
      />
      
      {/* Center circle */}
      <motion.div
        className="relative w-32 h-32 rounded-full bg-gradient-to-br from-primary/30 to-accent/30 flex items-center justify-center"
        animate={{
          boxShadow: isActive 
            ? ['0 0 30px hsl(var(--nova-cyan) / 0.8)', '0 0 50px hsl(var(--nova-cyan) / 1)', '0 0 30px hsl(var(--nova-cyan) / 0.8)']
            : '0 0 20px hsl(var(--nova-cyan) / 0.4)'
        }}
        transition={{
          duration: 1,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      >
        {/* Wave bars */}
        <div className="flex items-center justify-center gap-1">
          {[...Array(5)].map((_, i) => (
            <motion.div
              key={i}
              className="w-1 bg-primary rounded-full"
              animate={{
                height: isActive ? [8, 24, 8] : 8,
              }}
              transition={{
                duration: 0.5,
                repeat: Infinity,
                ease: "easeInOut",
                delay: i * 0.1
              }}
            />
          ))}
        </div>
      </motion.div>
      
      {/* Status text */}
      <motion.div
        className="absolute -bottom-12 text-center"
        animate={{
          opacity: [0.5, 1, 0.5]
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      >
        <p className="text-primary text-glow font-semibold">
          {isListening ? 'Listening...' : isSpeaking ? 'Speaking...' : 'Ready'}
        </p>
      </motion.div>
    </div>
  );
};

export default VoiceVisualizer;
