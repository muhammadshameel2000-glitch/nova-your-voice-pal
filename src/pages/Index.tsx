import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Mic, MicOff } from "lucide-react";
import VoiceVisualizer from "@/components/VoiceVisualizer";
import ChatMessage from "@/components/ChatMessage";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const Index = () => {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationHistory, setConversationHistory] = useState<Message[]>([]);
  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Initialize speech synthesis
    synthRef.current = window.speechSynthesis;

    // Initialize speech recognition
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = async (event: any) => {
        const transcript = event.results[0][0].transcript;
        console.log('Heard:', transcript);
        
        // Add user message
        const userMessage: Message = { role: 'user', content: transcript };
        setMessages(prev => [...prev, userMessage]);
        
        // Check for wake word
        if (transcript.toLowerCase().includes('hey nova') || transcript.toLowerCase().includes('nova')) {
          await processCommand(transcript);
        } else if (messages.length > 0 || conversationHistory.length > 0) {
          // If in conversation, process all commands
          await processCommand(transcript);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } else {
      toast({
        title: "Not Supported",
        description: "Speech recognition is not supported in this browser.",
        variant: "destructive"
      });
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, [messages, conversationHistory]);

  const processCommand = async (command: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('nova-chat', {
        body: { 
          message: command,
          conversationHistory 
        }
      });

      if (error) throw error;

      console.log('NOVA response:', data);

      // Handle tool calls
      if (data.type === 'tool_call') {
        const { toolCall } = data;
        
        switch (toolCall.name) {
          case 'open_website':
            window.open(toolCall.arguments.url, '_blank');
            speak(`Opening ${toolCall.arguments.siteName}`);
            break;
          case 'search_web':
            window.open(`https://www.google.com/search?q=${encodeURIComponent(toolCall.arguments.query)}`, '_blank');
            speak(`Searching for ${toolCall.arguments.query}`);
            break;
          case 'get_current_time':
            const currentTime = new Date().toLocaleTimeString();
            speak(`The current time is ${currentTime}`);
            break;
        }
        
        // Add assistant message
        const assistantMessage: Message = { 
          role: 'assistant', 
          content: data.message 
        };
        setMessages(prev => [...prev, assistantMessage]);
        setConversationHistory(prev => [...prev, { role: 'user', content: command }, assistantMessage]);
      } else {
        // Regular text response
        const assistantMessage: Message = { 
          role: 'assistant', 
          content: data.message 
        };
        setMessages(prev => [...prev, assistantMessage]);
        setConversationHistory(prev => [...prev, { role: 'user', content: command }, assistantMessage]);
        speak(data.message);
      }

    } catch (error) {
      console.error('Error processing command:', error);
      toast({
        title: "Error",
        description: "Failed to process command. Please try again.",
        variant: "destructive"
      });
    }
  };

  const speak = (text: string) => {
    if (synthRef.current) {
      synthRef.current.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      
      synthRef.current.speak(utterance);
    }
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      toast({
        title: "Not Supported",
        description: "Speech recognition is not supported in this browser.",
        variant: "destructive"
      });
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (error) {
        console.error('Error starting recognition:', error);
        toast({
          title: "Error",
          description: "Failed to start voice recognition.",
          variant: "destructive"
        });
      }
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8 relative overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] animate-pulse-slow" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/20 rounded-full blur-[120px] animate-pulse-slow" style={{ animationDelay: '1s' }} />
      </div>

      {/* Header */}
      <div className="text-center mb-12 z-10">
        <h1 className="text-6xl font-bold text-primary text-glow mb-4">NOVA</h1>
        <p className="text-muted-foreground text-lg">Your AI Voice Assistant</p>
      </div>

      {/* Voice visualizer */}
      <div className="mb-12 z-10">
        <VoiceVisualizer isListening={isListening} isSpeaking={isSpeaking} />
      </div>

      {/* Control button */}
      <Button
        onClick={toggleListening}
        size="lg"
        className={`rounded-full w-20 h-20 z-10 transition-all ${
          isListening 
            ? 'bg-destructive hover:bg-destructive/90 glow-cyan-strong' 
            : 'bg-primary hover:bg-primary/90 glow-cyan'
        }`}
      >
        {isListening ? (
          <MicOff className="w-8 h-8" />
        ) : (
          <Mic className="w-8 h-8" />
        )}
      </Button>

      <p className="mt-6 text-sm text-muted-foreground z-10">
        {isListening ? 'Click to stop listening' : 'Click to start listening or say "Hey NOVA"'}
      </p>

      {/* Chat history */}
      {messages.length > 0 && (
        <div className="fixed bottom-8 right-8 w-96 max-h-[60vh] overflow-y-auto bg-card/95 backdrop-blur-lg border border-primary/30 rounded-2xl p-6 z-20">
          <h3 className="text-lg font-semibold text-primary mb-4">Conversation</h3>
          <div className="space-y-2">
            {messages.map((msg, index) => (
              <ChatMessage key={index} role={msg.role} content={msg.content} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Index;
