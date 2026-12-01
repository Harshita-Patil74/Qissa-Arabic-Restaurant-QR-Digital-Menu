import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useMenu } from '../../context/MenuContext';
import { sendAssistantMessage, resetAssistantSession } from '../../services/api';
import { resolveDishImage, handleImageError } from '../../utils/imageHelper';
import DishComparison from './DishComparison';
import AllergenWarning from './AllergenWarning';
import IngredientInfo from './IngredientInfo';
import ArabicDictionary from './ArabicDictionary';
import {
  ArrowLeft,
  Bot,
  MoreVertical,
  Plus,
  Send,
  Heart,
  RotateCcw,
  X,
  Eye,
  Shield,
  Mic,
  Volume2,
  VolumeX,
  Globe,
} from 'lucide-react';
import VoiceInput from './VoiceInput';
import VoiceResponse from './VoiceResponse';
import SwipeableDishCards from './SwipeableDishCards';
import PersonalizedSuggestions from './PersonalizedSuggestions';

// Translations object for all static chatbot strings
const TRANSLATIONS = {
  en: {
    headerTitle: 'SOFRA',
    headerSubtitle: 'Food Assistant · Online',
    closeAria: 'Close Food Assistant',
    newConversationAria: 'Start a new conversation',
    newConversationLabel: 'New conversation',
    menuAria: 'Assistant options',
    welcome: "Marhaba! 👋 I'm SOFRA, your food assistant at Qissa. Ask me for spicy grills, hearty rice, mezze, or sweet desserts!",
    resetWelcome: 'New conversation started. What are you craving today? Ask for spicy grills, hearty rice, mezze, or sweet desserts!',
    lookingFor: 'What are you looking for?',
    suggestions: [
      { label: 'Something spicy', icon: '🔥', query: 'I want something spicy' },
      { label: 'Light & fresh', icon: '🥗', query: 'Show light and fresh salads or mezzes' },
      { label: 'Grilled specials', icon: '🍗', query: 'Show me grilled meat specials and kebabs' },
      { label: 'Rice dishes', icon: '🍚', query: 'I want authentic Arabic rice dishes or Mandi' },
      { label: 'Desserts', icon: '🍰', query: 'What desserts do you have?' },
      { label: "Chef's recommendations", icon: '✨', query: "What are the chef's top recommendations?" },
    ],
    inputPlaceholder: 'Ask anything about the menu...',
    languageLabel: 'LANGUAGE:',
    ariaEnglish: 'English',
    ariaArabic: 'العربية',
    voiceEnabledAria: 'Disable voice responses',
    voiceDisabledAria: 'Enable voice responses',
    activeLabel: 'Active:',
    preferencesTitle: 'Your Preferences',
    clearAll: 'Clear All',
    vegLabel: '🌱 Vegetarian',
    nonVegLabel: '🍖 Non-Vegetarian',
    flavoursPrefix: '👅 ',
    methodsPrefix: '🔥 ',
    pricePrefix: '💰 Under ₹',
    finding: 'Finding delicious recommendations...',
    error: "I apologize, I had trouble retrieving recommendations. Tap a suggestion chip or ask me again!",
    chefRecsAria: "Ask for chef's recommendations",
    sendAria: 'Send message',
    resetMenuItem: 'New conversation',
    resetPrefsMenuItem: 'Reset preferences',
    toggleAria: 'Open Food Assistant',
  },
  ar: {
    headerTitle: 'سُفْرَة',
    headerSubtitle: 'مساعد الطعام · متصل',
    closeAria: 'إغلاق مساعد الطعام',
    newConversationAria: 'بدء محادثة جديدة',
    newConversationLabel: 'محادثة جديدة',
    menuAria: 'خيارات المساعد',
    welcome: 'مرحباً! 👋 أنا سُفْرَة، مساعدك للطعام في قِصّة. اسألني عن المشاوي الحارة، الأرز الدسم، المقبلات، أو الحلويات اللذيذة!',
    resetWelcome: 'بدأت محادثة جديدة. ماذا تشتهي اليوم؟ اسأل عن المشاوي الحارة، الأرز الدسم، المقبلات، أو الحلويات!',
    lookingFor: 'ماذا تبحث؟',
    suggestions: [
      { label: 'حار ومُتبّل', icon: '🔥', query: 'أريد شيئاً حاراً' },
      { label: 'خفيف وطازج', icon: '🥗', query: 'أظهر لي السلطات والمقبلات الطازجة' },
      { label: 'مشاوي مميزة', icon: '🍗', query: 'أرني المشاوي والكباب المميزة' },
      { label: 'أطباق أرز', icon: '🍚', query: 'أريد أطباق أرز عربية أصيلة أو مندي' },
      { label: 'حلويات', icon: '🍰', query: 'ما الحلويات المتوفرة؟' },
      { label: 'توصيات الشيف', icon: '✨', query: 'ما هي أفضل توصيات الشيف؟' },
    ],
    inputPlaceholder: 'اسأل أي شيء عن القائمة...',
    languageLabel: 'اللغة:',
    ariaEnglish: 'English',
    ariaArabic: 'العربية',
    voiceEnabledAria: 'إيقاف الردود الصوتية',
    voiceDisabledAria: 'تفعيل الردود الصوتية',
    activeLabel: 'نشط:',
    preferencesTitle: 'تفضيلاتك',
    clearAll: 'مسح الكل',
    vegLabel: '🌱 نباتي',
    nonVegLabel: '🍖 غير نباتي',
    flavoursPrefix: '👅 ',
    methodsPrefix: '🔥 ',
    pricePrefix: '💰 أقل من ₹',
    finding: 'جاري البحث عن توصيات لذيذة...',
    error: 'أعتذر، واجهت مشكلة في جلب التوصيات. اضغط على اقتراح أو اسأل مرة أخرى!',
    chefRecsAria: 'اسأل عن توصيات الشيف',
    sendAria: 'إرسال الرسالة',
    resetMenuItem: 'محادثة جديدة',
    resetPrefsMenuItem: 'إعادة تعيين التفضيلات',
    toggleAria: 'فتح مساعد الطعام',
  },
};

const readFavorites = () => {
  try {
    return JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
  } catch {
    return [];
  }
};

const toggleFavoriteId = (id) => {
  const favs = readFavorites();
  const exists = favs.includes(id);
  const updated = exists ? favs.filter((item) => item !== id) : [...favs, id];
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
  return !exists;
};

// De-duplicate preference chips by type
const deduplicateChips = (chips) => {
  const seen = new Set();
  return chips.filter((chip) => {
    const key = `${chip.type}:${chip.label}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const FoodAssistant = ({ isOpenExternal, onCloseExternal, onOpenExternal }) => {
  const {
    restaurant,
    setSelectedDish,
    assistantOpen,
    setAssistantOpen,
    assistantInitialQuery,
    setAssistantInitialQuery,
    chatMessages,
    setChatMessages,
  } = useMenu();

  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = assistantOpen || (isOpenExternal !== undefined ? isOpenExternal : internalOpen);

  const setIsOpen = (val) => {
    if (setAssistantOpen) setAssistantOpen(val);
    setInternalOpen(val);
    if (val && onOpenExternal) onOpenExternal();
    if (!val && onCloseExternal) onCloseExternal();
  };

  // Use context messages directly for cross-page persistence
  const messages = chatMessages;
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [activePreferences, setActivePreferences] = useState({});
  const [preferenceChips, setPreferenceChips] = useState([]);
  const [showMenuOptions, setShowMenuOptions] = useState(false);
  const [favorites, setFavorites] = useState(() => readFavorites());
  // Phase 3: Panel state for comparison, ingredients, allergens, dictionary
  const [openPanel, setOpenPanel] = useState(null); // 'compare' | 'ingredient_info' | 'allergen_info' | 'arabic_dictionary'
  const [panelData, setPanelData] = useState(null);
  // Phase 4: Voice state
  const [voiceLanguage, setVoiceLanguage] = useState('en-US');
  const [voiceResponsesEnabled, setVoiceResponsesEnabled] = useState(false);
  // Phase 4: Shortlist and skipped dishes (session-based)
  const [shortlistedIds, setShortlistedIds] = useState([]);
  const [skippedIds, setSkippedIds] = useState([]);

  const isArabic = voiceLanguage === 'ar-SA';
  const t = TRANSLATIONS[isArabic ? 'ar' : 'en'];

  const suggestionChips = useMemo(() => t.suggestions, [isArabic]);

  const messagesEndRef = useRef(null);

  const getSessionId = () => {
    let id = sessionStorage.getItem('qissa_assistant_session_id');
    if (!id) {
      id = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      sessionStorage.setItem('qissa_assistant_session_id', id);
    }
    return id;
  };

  useEffect(() => {
    if (isOpen && chatMessages.length === 0) {
      setChatMessages([
        {
          id: 'welcome',
          sender: 'assistant',
          text: restaurant?.chatbotSettings?.welcomeMessage || t.welcome,
          showChips: true,
          dishes: [],
        },
      ]);
    }
    // Re-render welcome message on language change if it's still the only message
    if (isOpen && chatMessages.length === 1 && chatMessages[0].id === 'welcome') {
      setChatMessages([
        {
          id: 'welcome',
          sender: 'assistant',
          text: restaurant?.chatbotSettings?.welcomeMessage || t.welcome,
          showChips: true,
          dishes: [],
        },
      ]);
    }
  }, [isOpen, chatMessages.length, restaurant, isArabic]);

  useEffect(() => {
    if (isOpen) {
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      messagesEndRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }, [chatMessages, isOpen, loading]);

  useEffect(() => {
    if (isOpen && assistantInitialQuery) {
      const q = assistantInitialQuery;
      if (setAssistantInitialQuery) setAssistantInitialQuery(null);
      handleSend(q);
    }
  }, [isOpen, assistantInitialQuery]);

  const handleSend = async (queryText, options = {}) => {
    const text = queryText !== undefined ? queryText : inputText;
    if ((!text.trim() && !options.action) || loading) return;

    const sessionId = getSessionId();
    const isResetConversation = /new conversation/i.test(text);

    if (text.trim() && options.action !== 'feedback_negative' && options.action !== 'more') {
      const userMsg = {
        id: Date.now().toString(),
        sender: 'user',
        text: text.trim(),
      };
      setChatMessages((prev) => [...prev, userMsg]);
    }

    setInputText('');
    setLoading(true);

    try {
      const response = isResetConversation
        ? await resetAssistantSession(sessionId)
        : await sendAssistantMessage(text.trim(), {
            sessionId,
            ...options,
          });

      setActivePreferences(response.activePreferences || {});
      setPreferenceChips(deduplicateChips(response.preferenceChips || []));

      // Phase 3: Open specialized panel based on currentIntent
      if (response.currentIntent === 'compare') {
        setOpenPanel('compare');
        setPanelData({
          type: 'compare',
          dishes: response.dishes || [],
          reply: response.reply,
        });
      } else if (response.currentIntent === 'ingredient_info') {
        const dish = response.dishes?.[0];
        setOpenPanel('ingredient_info');
        setPanelData({
          type: 'ingredient_info',
          dishName: dish?.name || '',
          ingredients: dish?.ingredients || [],
          arabicName: dish?.arabicName,
          reply: response.reply,
          contains: response.reply?.includes('Yes') ? true : response.reply?.includes('No') ? false : null,
          queryIngredient: null,
        });
      } else if (response.currentIntent === 'allergen_info') {
        const dish = response.dishes?.[0];
        const replyText = response.reply || '';
        let status = 'incomplete';
        if (replyText.includes('recorded as containing')) status = 'present';
        else if (replyText.includes('don\'t have verified')) status = 'unknown';
        else if (replyText.includes('incomplete')) status = 'incomplete';
        else if (replyText.includes('Verified allergen records')) status = 'absent';
        
        setOpenPanel('allergen_info');
        setPanelData({
          type: 'allergen_info',
          dishName: dish?.name || '',
          allergens: dish?.allergens || [],
          reply: response.reply,
          status,
          arabicName: dish?.arabicName,
        });
      } else if (response.currentIntent === 'arabic_dictionary') {
        setOpenPanel('arabic_dictionary');
        setPanelData({
          type: 'arabic_dictionary',
          reply: response.reply,
        });
      }

      const botMsg = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        text: response.reply,
        dishes: response.dishes || [],
        suggestions: response.suggestions || [],
      };
      setChatMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error('Chatbot error:', err);
      setChatMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'assistant',
          text: t.error,
          dishes: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceTranscript = useCallback((text) => {
    setInputText(text);
    // Auto-submit voice transcript
    handleSend(text);
  }, []);

  const handleReset = async () => {
    const sessionId = getSessionId();
    setLoading(true);
    setShowMenuOptions(false);
    try {
      await resetAssistantSession(sessionId);
      setActivePreferences({});
      setPreferenceChips([]);
      setChatMessages([
        {
          id: Date.now().toString(),
          sender: 'assistant',
          text: t.resetWelcome,
          showChips: true,
          dishes: [],
        },
      ]);
    } catch (err) {
      console.error('Reset failed:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFavorite = (event, dishId) => {
    event?.stopPropagation();
    const next = toggleFavoriteId(dishId);
    setFavorites(readFavorites());
    return next;
  };

  const handleViewDetails = (event, dish) => {
    event?.stopPropagation();
    if (dish.isAvailable === false) return;
    setSelectedDish(dish);
  };

  const handleShortlist = (dish) => {
    if (shortlistedIds.includes(dish._id)) {
      setShortlistedIds(shortlistedIds.filter((id) => id !== dish._id));
    } else {
      setShortlistedIds([...shortlistedIds, dish._id]);
    }
  };

  const handleSkip = (dish) => {
    if (!skippedIds.includes(dish._id)) {
      setSkippedIds([...skippedIds, dish._id]);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-[calc(16px+env(safe-area-inset-bottom))] right-[calc(16px+env(safe-area-inset-right))] z-50 w-12 h-12 sm:bottom-10 sm:right-6 sm:w-14 sm:h-14 rounded-full bg-gold-gradient hover:bg-gold-gradient-hover text-white flex items-center justify-center shadow-lg hover:scale-110 active:scale-95 transition-all cursor-pointer motion-reduce:transform-none motion-reduce:transition-none"
        aria-label={t.toggleAria}
      >
        <Bot className="w-6 h-6 sm:w-7 sm:h-7" />
        <span className="absolute -top-1 -right-1 w-3 h-3 bg-gold border-2 border-white rounded-full animate-pulse motion-reduce:animate-none" />
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-[9998] flex items-end justify-end animate-fade-in motion-reduce:animate-none">
      {/* Click outside to close on desktop */}
      <div className="hidden sm:block absolute inset-0" onClick={() => setIsOpen(false)} />

      {/* Panel container: fixed right, z-index ABOVE site header */}
      <div className="qissa-chatbot fixed top-4 right-4 bottom-4 w-[420px] max-w-[calc(100vw-32px)] bg-[#1a1512] rounded-[20px] border border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden z-[9999] max-[640px]:inset-0 max-[640px]:w-auto max-[640px]:max-w-none max-[640px]:rounded-none max-[640px]:pt-[env(safe-area-inset-top)] max-[640px]:pb-[env(safe-area-inset-bottom)] max-[640px]:pl-[env(safe-area-inset-left)] max-[640px]:pr-[env(safe-area-inset-right)]" dir={isArabic ? 'rtl' : 'ltr'}>
        {/* Header bar - fixed height, flex row */}
        <div className="h-16 px-4 flex items-center justify-between gap-3 shrink-0 border-b border-white/10">
          <button
            onClick={() => setIsOpen(false)}
            className="w-8 h-8 flex items-center justify-center text-heading hover:text-gold rounded-full hover:bg-white/5 transition-colors cursor-pointer shrink-0"
            aria-label={t.closeAria}
          >
            <ArrowLeft className="hidden w-5 h-5 stroke-[2.5] sm:block" />
            <X className="w-5 h-5 stroke-[2.5] sm:hidden" />
          </button>
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="w-9 h-9 rounded-full bg-gold-gradient text-white flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="flex flex-col min-w-0">
              <h3 className="font-serif font-bold text-[18px] leading-none text-white truncate">
                {t.headerTitle}
              </h3>
              <span className="text-[12px] text-gray-400 leading-none">{t.headerSubtitle}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleReset}
              className="max-[479px]:px-3 max-[479px]:w-9 max-[479px]:h-9 flex items-center justify-center px-3 py-1.5 rounded-full text-[11px] font-semibold text-gray-300 hover:text-gold hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
              aria-label={t.newConversationAria}
              title={t.newConversationAria}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="max-[479px]:hidden"> {t.newConversationLabel}</span>
            </button>
            <div className="relative">
              <button
                onClick={() => setShowMenuOptions(!showMenuOptions)}
                className="w-8 h-8 flex items-center justify-center text-gray-300 hover:text-white rounded-full hover:bg-white/5 transition-colors cursor-pointer"
                aria-label={t.menuAria}
                aria-expanded={showMenuOptions}
              >
                <MoreVertical className="w-5 h-5" />
              </button>
              {showMenuOptions && (
                <div className="absolute right-0 top-10 w-48 bg-[#1a1512] rounded-xl shadow-xl border border-white/10 py-1.5 z-30 animate-fade-in motion-reduce:animate-none">
                  <button
                    onClick={handleReset}
                    className="w-full px-3.5 py-2 text-left text-xs font-semibold text-gray-300 hover:bg-white/5 hover:text-gold flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.resetMenuItem}</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowMenuOptions(false);
                      handleSend('Reset preferences');
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-semibold text-gray-300 hover:bg-white/5 hover:text-gold flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{t.resetPrefsMenuItem}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Active preference chips - de-duplicated */}
        {preferenceChips.length > 0 && (
          <div className="px-4 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            <span className="text-[10px] font-bold text-gray-400 shrink-0">{t.activeLabel}</span>
            {preferenceChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => handleSend(chip.removeQuery)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5 text-gray-300 text-[10px] font-semibold hover:bg-white/10 hover:text-gold transition-colors cursor-pointer shrink-0"
                aria-label={`Remove ${chip.label} preference`}
              >
                {chip.label}
                <X className="w-3 h-3" />
              </button>
            ))}
          </div>
        )}

        {/* Scrollable message area */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4 no-scrollbar [&::-webkit-scrollbar]:w-[6px] [&::-webkit-scrollbar-track]:transparent [&::-webkit-scrollbar-thumb]:bg-[#d4a017]/50 [&::-webkit-scrollbar-thumb]:rounded-full">
          {messages.map((msg) => (
            <div key={msg.id} className="space-y-3">
              {msg.sender === 'user' ? (
                <div className="flex justify-end">
                  <div className="max-w-[82%] bg-gold-gradient text-white rounded-2xl rounded-tr-xs px-4 py-2.5 text-xs sm:text-sm font-medium shadow-2xs leading-relaxed" dir="auto">
                    {msg.text}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-7 h-7 rounded-full bg-gold-gradient flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4 text-white" />
                    </div>
                    <div className="max-w-[85%] bg-[#2a231d] rounded-[16px] rounded-es-[4px] px-4 py-3 text-[15px] leading-[1.5] text-white whitespace-pre-line" dir="auto" style={{ fontFamily: isArabic ? '"Cairo", "Noto Sans Arabic", sans-serif' : 'inherit', lineHeight: isArabic ? 1.7 : 1.5 }}>
                      {msg.text}
                    </div>
                  </div>
                  <VoiceResponse
                    text={msg.text}
                    isEnabled={voiceResponsesEnabled}
                    voiceLanguage={voiceLanguage === 'ar-SA' ? 'ar' : 'en'}
                  />

                  {msg.showChips && (
                    <div className="ps-10 space-y-2">
                      <span className="text-[12px] font-bold text-gray-400 block mb-2">
                        {t.lookingFor}
                      </span>
                      <div className="grid grid-cols-2 gap-[10px]">
                        {suggestionChips.map((chip, idx) => (
                          <button
                            key={idx}
                            onClick={() => handleSend(chip.query)}
                            className="flex items-center gap-2 px-4 py-[10px] rounded-full bg-transparent border border-[#d4a017]/40 text-[13px] font-medium text-gray-200 hover:bg-[#d4a017]/12 hover:text-white transition-all text-start cursor-pointer min-h-[44px] h-auto leading-tight"
                            style={idx === suggestionChips.length - 1 && suggestionChips.length % 2 === 1 ? { gridColumn: '1 / -1' } : {}}
                          >
                            <span className="text-base">{chip.icon}</span>
                            <span className="min-w-0">{chip.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {msg.dishes && msg.dishes.length > 0 && (
                    <div className="pl-9 pt-1">
                      <SwipeableDishCards
                        dishes={msg.dishes}
                        shortlistedIds={shortlistedIds}
                        skippedIds={skippedIds}
                        onShortlist={handleShortlist}
                        onSkip={handleSkip}
                        onViewDetails={(dish) => handleViewDetails(null, dish)}
                      />
                      <PersonalizedSuggestions
                        allDishes={msg.dishes}
                        shortlistedIds={shortlistedIds}
                        skippedIds={skippedIds}
                        preferences={activePreferences}
                        onShortlist={handleShortlist}
                        onSkip={handleSkip}
                        onViewDetails={(dish) => handleViewDetails(null, dish)}
                      />
                    </div>
                  )}

                  {msg.suggestions && msg.suggestions.length > 0 && (
                    <div className="pl-9 pt-1 flex flex-wrap gap-1.5">
                      {msg.suggestions.map((chip, sIdx) => (
                        <button
                          key={sIdx}
                          type="button"
                          onClick={() => handleSend(chip)}
                          className="px-2.5 py-1 rounded-full bg-card hover:bg-gold-gradient/10 text-body hover:text-gold text-[11px] font-medium transition-all shadow-2xs hover:shadow-xs cursor-pointer"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 pl-9 text-xs text-card" role="status" aria-live="polite">
              <div className="w-2 h-2 rounded-full bg-gold animate-ping motion-reduce:animate-none" />
              <span>{t.finding}</span>
            </div>
          )}

          {/* Phase 4: Interactive Preference Controls - de-duplicated */}
          {Object.keys(activePreferences).length > 0 && (
            <div className="px-4 py-2 bg-card/50">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-bold text-card">{t.preferencesTitle}</span>
                <button
                  type="button"
                  onClick={() => handleSend('Reset preferences')}
                  className="text-[10px] font-bold text-gold hover:text-gold-gradient transition-colors cursor-pointer"
                  aria-label={t.clearAll}
                >
                  {t.clearAll}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {activePreferences.foodType && (
                  <button
                    type="button"
                    onClick={() => {
                      const query = isArabic
                        ? (activePreferences.foodType === 'veg' ? 'أريد طعاماً نباتياً فقط' : 'أريد طعاماً غير نباتي فقط')
                        : (activePreferences.foodType === 'veg' ? 'Only vegetarian food' : 'Only non-vegetarian food');
                      handleSend(query);
                    }}
                    className="px-3 py-1.5 rounded-full bg-card text-[10px] font-bold text-body hover:bg-border hover:text-gold transition-colors cursor-pointer"
                  >
                    {isArabic
                      ? (activePreferences.foodType === 'veg' ? t.vegLabel : t.nonVegLabel)
                      : (activePreferences.foodType === 'veg' ? '🌱 Vegetarian' : '🍖 Non-Vegetarian')}
                  </button>
                )}
                {activePreferences.flavours?.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleSend(isArabic ? `أريد طعام ${activePreferences.flavours.join('، ')}` : `I want ${activePreferences.flavours.join(', ')} food`)}
                    className="px-3 py-1.5 rounded-full bg-card text-[10px] font-bold text-body hover:bg-border hover:text-gold transition-colors cursor-pointer"
                  >
                    {t.flavoursPrefix}{activePreferences.flavours.map((f) => f.charAt(0).toUpperCase() + f.slice(1)).join(isArabic ? '، ' : ', ')}
                  </button>
                )}
                {activePreferences.preparationMethods?.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleSend(isArabic ? `أرني أطباق ${activePreferences.preparationMethods.join('، ')}` : `Show me ${activePreferences.preparationMethods.join(', ')} dishes`)}
                    className="px-3 py-1.5 rounded-full bg-card text-[10px] font-bold text-body hover:bg-border hover:text-gold transition-colors cursor-pointer"
                  >
                    {t.methodsPrefix}{activePreferences.preparationMethods.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(isArabic ? '، ' : ', ')}
                  </button>
                )}
                {activePreferences.maxPrice && (
                  <button
                    type="button"
                    onClick={() => handleSend(isArabic ? `أطباق بأقل من ₹${activePreferences.maxPrice}` : `Dishes under ₹${activePreferences.maxPrice}`)}
                    className="px-3 py-1.5 rounded-full bg-card text-[10px] font-bold text-body hover:bg-border hover:text-gold transition-colors cursor-pointer"
                  >
                    {t.pricePrefix}{activePreferences.maxPrice}
                  </button>
                )}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input bar + Footer (fixed at bottom) */}
        <div className="shrink-0 p-4 space-y-3">
          {/* Input row: rounded container with +, input, mic, send */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 bg-[#241d18] border border-white/10 rounded-[28px] px-4 py-2 focus-within:border-[#d4a017] focus-within:shadow-[0_0_0_3px_rgba(212,160,23,0.2)] transition-all"
          >
            <button
              type="button"
              onClick={() => handleSend("Chef's recommendations")}
              className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white rounded-full hover:bg-white/5 transition-colors cursor-pointer shrink-0"
              title={t.chefRecsAria}
              aria-label={t.chefRecsAria}
            >
              <Plus className="w-5 h-5" />
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={t.inputPlaceholder}
              className="flex-1 bg-transparent border-none outline-none text-sm text-white placeholder-gray-500"
              aria-label={t.chefRecsAria}
            />

            <VoiceInput
              onTranscript={handleVoiceTranscript}
              language={voiceLanguage}
            />

            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="w-10 h-10 rounded-full bg-gold-gradient hover:bg-gold-gradient-hover disabled:opacity-50 text-white flex items-center justify-center shadow-[0_4px_12px_rgba(212,160,23,0.3)] transition-all cursor-pointer shrink-0"
              aria-label={t.sendAria}
            >
              <Send className="w-4 h-4 ml-0.5 rtl:-scale-x-100" />
            </button>
          </form>

          {/* Footer row: LANGUAGE label + EN/عربي toggles | mute button */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">{t.languageLabel}</span>
              <div className="flex items-center gap-1 bg-white/5 rounded-full p-0.5" dir="ltr">
                <button
                  type="button"
                  onClick={() => setVoiceLanguage('en-US')}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors ${
                    voiceLanguage === 'en-US'
                      ? 'bg-gold-gradient text-white shadow-[0_2px_8px_rgba(212,160,23,0.3)]'
                      : 'text-gray-400 hover:text-white'
                  }`}
                  aria-label={t.ariaEnglish}
                  aria-pressed={voiceLanguage === 'en-US'}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceLanguage('ar-SA')}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors ${
                    voiceLanguage === 'ar-SA'
                      ? 'bg-gold-gradient text-white shadow-[0_2px_8px_rgba(212,160,23,0.3)]'
                      : 'text-gray-400 hover:text-white'
                  }`}
                  aria-label={t.ariaArabic}
                  aria-pressed={voiceLanguage === 'ar-SA'}
                >
                  عربي
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setVoiceResponsesEnabled(!voiceResponsesEnabled)}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                voiceResponsesEnabled
                  ? 'bg-gold-gradient text-white shadow-[0_2px_8px_rgba(212,160,23,0.3)]'
                  : 'bg-white/5 text-gray-300 hover:bg-white/10'
              }`}
              title={voiceResponsesEnabled ? t.voiceEnabledAria : t.voiceDisabledAria}
              aria-label={voiceResponsesEnabled ? t.voiceEnabledAria : t.voiceDisabledAria}
              aria-pressed={voiceResponsesEnabled}
            >
              {voiceResponsesEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Phase 3: Specialized panels overlay */}
        {openPanel && panelData && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => { setOpenPanel(null); setPanelData(null); }}>
            <div className="w-full sm:w-[400px] md:w-[480px] max-h-[90vh] overflow-y-auto bg-pattern rounded-2xl shadow-2xl m-4 flex flex-col" onClick={(e) => e.stopPropagation()}>
              {openPanel === 'compare' && (
                <DishComparison
                  dishes={panelData.dishes}
                  onClose={() => { setOpenPanel(null); setPanelData(null); }}
                  onIngredientQuery={(dishName) => { setOpenPanel(null); setPanelData(null); handleSend(`What ingredients are in ${dishName}?`); }}
                  onAllergenQuery={(dishName) => { setOpenPanel(null); setPanelData(null); handleSend(`Does ${dishName} contain allergens?`); }}
                  onCompareMore={() => { setOpenPanel(null); setPanelData(null); handleSend('Compare other dishes'); }}
                />
              )}
              {openPanel === 'ingredient_info' && (
                <IngredientInfo
                  dishName={panelData.dishName}
                  ingredients={panelData.ingredients}
                  queryIngredient={null}
                  contains={null}
                  onClose={() => { setOpenPanel(null); setPanelData(null); }}
                  onAllergenQuery={() => { setOpenPanel(null); setPanelData(null); handleSend(`Does ${panelData.dishName} contain allergens?`); }}
                />
              )}
              {openPanel === 'allergen_info' && (
                <AllergenWarning
                  dishName={panelData.dishName}
                  allergen={null}
                  status={panelData.status}
                  details={panelData.reply}
                  onClose={() => { setOpenPanel(null); setPanelData(null); }}
                  onCompare={() => { setOpenPanel(null); setPanelData(null); handleSend('Compare dishes'); }}
                  onIngredientQuery={() => { setOpenPanel(null); setPanelData(null); handleSend(`What ingredients are in ${panelData.dishName}?`); }}
                />
              )}
              {openPanel === 'arabic_dictionary' && (
                <ArabicDictionary
                  term={panelData.reply || ''}
                  arabicTerm={null}
                  explanation={panelData.reply || ''}
                  category={null}
                  isQissaSpecific={null}
                  onClose={() => { setOpenPanel(null); setPanelData(null); }}
                  onTranslate={() => { setOpenPanel(null); setPanelData(null); handleSend('Translate to Arabic'); }}
                  onExplainMore={() => { setOpenPanel(null); setPanelData(null); handleSend('Explain more dish names'); }}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};