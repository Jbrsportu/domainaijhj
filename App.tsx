
import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import type { AppMode, FilterOptions } from './types';
import { generateDomainsFromKeywords, generateRandomDomains, filterForBrandableDomains } from './services/geminiService';
import ResultsDisplay from './components/ResultsDisplay';
import { SparklesIcon, DiceIcon, UploadIcon, SearchIcon, FilterIcon, EyeIcon, EyeOffIcon } from './components/Icons';

const Header: React.FC = () => (
  <header className="text-center p-4 mb-4">
    <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-pink-500 mb-2 text-glow">
      Domain Genie AI
    </h1>
  </header>
);

const ApiKeyManager: React.FC<{ apiKey: string; setApiKey: (key: string) => void; }> = ({ apiKey, setApiKey }) => {
  const [showKey, setShowKey] = useState(false);

  return (
    <div className="mb-6 p-4 bg-slate-800/50 rounded-lg border border-slate-700/60 animate-fade-in-up">
      <div className="flex items-center justify-between mb-2">
        <label htmlFor="apiKey" className="font-semibold text-slate-200">
          Your Gemini API Key
        </label>
        <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
          Get an API Key &rarr;
        </a>
      </div>
      <div className="relative flex items-center">
        <input
          id="apiKey"
          type={showKey ? 'text' : 'password'}
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="Enter your Gemini API key"
          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 pr-10 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition"
          aria-label="Gemini API Key"
        />
        <button
          type="button"
          onClick={() => setShowKey(!showKey)}
          className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-200 transition-colors"
          aria-label={showKey ? 'Hide API Key' : 'Show API Key'}
        >
          {showKey ? <EyeOffIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
        </button>
      </div>
      {!apiKey && (
        <p className="text-xs text-yellow-400/80 mt-2">
          An API key is required for all AI features. Your key is stored in your browser's local storage.
        </p>
      )}
    </div>
  );
};

interface ModeSwitcherProps {
  mode: AppMode;
  onSwitch: (mode: AppMode) => void;
}

const ModeSwitcher: React.FC<ModeSwitcherProps> = ({ mode, onSwitch }) => (
    <div className="relative flex justify-center my-8 bg-slate-800/60 p-1 rounded-full w-full max-w-xs mx-auto">
        <div
            className={`absolute top-1 bottom-1 w-[calc(50%-4px)] bg-indigo-600 rounded-full transition-all duration-300 ease-out`}
            style={{
                left: mode === 'ai' ? 'calc(25%)' : 'calc(75%)',
                transform: 'translateX(-50%)',
            }}
        ></div>
        <button
            onClick={() => onSwitch('ai')}
            className={`relative z-10 px-4 py-2 text-sm font-semibold rounded-full w-1/2 transition-colors duration-300 ${
                mode === 'ai' ? 'text-white' : 'text-slate-300 hover:text-white'
            }`}
        >
            AI Discovery
        </button>
        <button
            onClick={() => onSwitch('list')}
            className={`relative z-10 px-4 py-2 text-sm font-semibold rounded-full w-1/2 transition-colors duration-300 ${
                mode === 'list' ? 'text-white' : 'text-slate-300 hover:text-white'
            }`}
        >
            My Domain List
        </button>
    </div>
);

interface FilterPanelProps {
  filters: FilterOptions;
  onFilterChange: (newFilters: Partial<FilterOptions>) => void;
  isListLoading: boolean;
  mode: AppMode;
  myDomains: string[];
  apiKeyIsSet: boolean;
}

const FilterPanel: React.FC<FilterPanelProps> = ({ filters, onFilterChange, isListLoading, mode, myDomains, apiKeyIsSet }) => {
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    onFilterChange({ [name]: type === 'checkbox' ? checked : value });
  };
  
  const handleLengthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const { name, value } = e.target;
      const numValue = value === '' ? 0 : parseInt(value, 10);
      if (!isNaN(numValue) && numValue >= 0) {
        onFilterChange({ [name]: numValue });
      }
  };
  
  const handleRadioChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    onFilterChange({ [name]: value });
  };


  return (
    <div className="bg-slate-800/40 p-5 rounded-lg border border-slate-700/80 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 text-sm animate-fade-in-up">
      {/* TLD Filter */}
      <div>
        <label htmlFor="tlds" className="block font-medium text-slate-300 mb-2">TLDs</label>
        <input
          type="text"
          id="tlds"
          name="tlds"
          value={filters.tlds}
          onChange={handleInputChange}
          placeholder="e.g. com, ai, io"
          className="w-full bg-slate-800 border border-slate-600/80 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition"
          disabled={isListLoading}
        />
      </div>
      
      {/* Length Filter */}
      <div className="flex items-end gap-2">
        <div>
          <label htmlFor="minLength" className="block font-medium text-slate-300 mb-2">Min Len</label>
          <input
            type="number"
            id="minLength"
            name="minLength"
            min="0"
            value={filters.minLength}
            onChange={handleLengthChange}
            className="w-full bg-slate-800 border border-slate-600/80 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition"
            disabled={isListLoading}
          />
        </div>
        <div>
          <label htmlFor="maxLength" className="block font-medium text-slate-300 mb-2">Max Len</label>
          <input
            type="number"
            id="maxLength"
            name="maxLength"
            min="0"
            value={filters.maxLength}
            onChange={handleLengthChange}
            className="w-full bg-slate-800 border border-slate-600/80 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition"
            disabled={isListLoading}
          />
        </div>
      </div>
      
      {/* Keyword Position Filter */}
      {mode === 'ai' && (
        <div className="flex flex-col justify-center">
            <label className="block font-medium text-slate-300 mb-2">Keyword Position</label>
            <div className="flex items-center gap-4">
              {(['any', 'start', 'end'] as const).map((pos) => (
                <label key={pos} className="flex items-center text-slate-300 capitalize cursor-pointer">
                  <input
                    type="radio"
                    name="keywordPosition"
                    value={pos}
                    checked={filters.keywordPosition === pos}
                    onChange={handleRadioChange}
                    className="h-4 w-4 border-slate-500 bg-slate-700 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    disabled={isListLoading || !apiKeyIsSet}
                  />
                  <span className="ml-2">{pos}</span>
                </label>
              ))}
            </div>
        </div>
      )}

      {/* Checkboxes Group */}
      <div className="md:col-span-2 lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 pt-2">
          <div className="flex items-center">
            <input
              type="checkbox"
              id="excludeNumbersHyphens"
              name="excludeNumbersHyphens"
              checked={filters.excludeNumbersHyphens}
              onChange={handleInputChange}
              className="h-4 w-4 rounded border-slate-500 bg-slate-700 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              disabled={isListLoading}
            />
            <label htmlFor="excludeNumbersHyphens" className="ml-3 text-slate-300 select-none cursor-pointer">Exclude numbers & hyphens</label>
          </div>
          <div className="flex items-center">
            <input
              type="checkbox"
              id="brandableOnly"
              name="brandableOnly"
              checked={filters.brandableOnly}
              onChange={handleInputChange}
              className="h-4 w-4 rounded border-slate-500 bg-slate-700 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              disabled={isListLoading || !apiKeyIsSet || (mode === 'list' && myDomains.length === 0)}
              title={!apiKeyIsSet ? "Please provide an API key to use this AI filter" : (mode === 'list' && myDomains.length === 0 ? "Upload a list to use this filter" : (mode === 'ai' ? "Include brandability in AI generation criteria" : "Filter for brandable names using AI"))}
            />
            <label htmlFor="brandableOnly" className="ml-3 text-slate-300 flex items-center gap-1.5 select-none cursor-pointer">
              Brandable & English words only
              <SparklesIcon className="w-4 h-4 text-pink-400" />
            </label>
          </div>
      </div>
    </div>
  );
};

const initialFilterOptions: FilterOptions = {
  tlds: '',
  excludeNumbersHyphens: false,
  minLength: 4,
  maxLength: 15,
  brandableOnly: false,
  keywordPosition: 'any',
};

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>('ai');
  const [keywords, setKeywords] = useState('');
  const [aiResults, setAiResults] = useState<string[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [historyAiResults, setHistoryAiResults] = useState<Set<string>>(new Set());
  const [myDomains, setMyDomains] = useState<string[]>([]);
  const [listError, setListError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [filters, setFilters] = useState<FilterOptions>({ ...initialFilterOptions });
  const [isFilterPanelVisible, setIsFilterPanelVisible] = useState(true);
  const [activeListSearchTerm, setActiveListSearchTerm] = useState('');
  const [activeAiKeywords, setActiveAiKeywords] = useState('');
  const [brandableResults, setBrandableResults] = useState<string[] | null>(null);
  const [isBrandabilityLoading, setIsBrandabilityLoading] = useState(false);
  const [apiKey, setApiKey] = useState<string>(() => localStorage.getItem('gemini_api_key') || '');
  const workerRef = useRef<Worker | null>(null);
  
  useEffect(() => {
    localStorage.setItem('gemini_api_key', apiKey);
  }, [apiKey]);

  useEffect(() => {
    const workerCode = `
      self.onmessage = (event) => {
        const text = event.data;
        if (typeof text === 'string') {
          const parsedDomains = text
            .split(new RegExp('\\\\r?\\\\n'))
            .map(line => {
              const potentialDomain = line.trim().split(/[\\s,;\\t]+/)[0];
              return potentialDomain.toLowerCase();
            })
            .filter(d => d.length > 0 && d.includes('.') && !d.includes(' '));
          
          const uniqueDomains = [...new Set(parsedDomains)];
          self.postMessage(uniqueDomains);
        }
      };
    `;
    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(blob);
    workerRef.current = new Worker(workerUrl);
    workerRef.current.onmessage = (event: MessageEvent<string[]>) => {
      setMyDomains(event.data);
      setInputValue(''); 
      setActiveListSearchTerm('');
      setIsParsing(false);
      setListError(null);
      setAiResults([]);
      setAiError(null);
    };
    workerRef.current.onerror = (error) => {
      console.error('Worker error:', error);
      setListError("An error occurred while parsing the file.");
      setIsParsing(false);
    };
    return () => {
      workerRef.current?.terminate();
      URL.revokeObjectURL(workerUrl);
    };
  }, []);

  const handleAiAction = useCallback(() => {
    setAiError(null);
    setAiResults([]);
    setIsAiLoading(true);
  }, []);

  const handleGenerate = useCallback(async () => {
    if (!apiKey) {
      setAiError("Please enter your Gemini API key above.");
      return;
    }
    if (!keywords.trim()) {
      setAiError("Please enter some keywords.");
      return;
    }
    setActiveAiKeywords(keywords);
    handleAiAction();
    if (myDomains.length > 0) {
      setLoadingMessage("Searching your list...");
      setTimeout(() => {
        const searchKeywords = keywords.trim().toLowerCase().split(/[\s,]+/).filter(Boolean);
        const results = myDomains.filter(domain => 
          searchKeywords.every(kw => domain.includes(kw))
        );
        setAiResults(results);
        setIsAiLoading(false);
      }, 50);
    } else {
      setLoadingMessage("Summoning domain ideas...");
      try {
        const domains = await generateDomainsFromKeywords(apiKey, keywords, filters, Array.from(historyAiResults));
        const newUniqueDomains = domains.filter(d => !historyAiResults.has(d));
        setAiResults(newUniqueDomains);
        setHistoryAiResults(prev => new Set([...prev, ...newUniqueDomains]));
      } catch (e: any) {
        setAiError(e.message || "An unknown error occurred during generation.");
      } finally {
        setIsAiLoading(false);
      }
    }
  }, [apiKey, keywords, myDomains, handleAiAction, historyAiResults, filters]);

  const handleAiRandom = useCallback(async () => {
    if (!apiKey) {
      setAiError("Please enter your Gemini API key above.");
      return;
    }
    setActiveAiKeywords('');
    handleAiAction();
    setKeywords('');
    if (myDomains.length > 0) {
      setLoadingMessage("Picking from your list...");
      setTimeout(() => {
        const shuffled = [...myDomains].sort(() => 0.5 - Math.random());
        setAiResults(shuffled);
        setIsAiLoading(false);
      }, 50);
    } else {
      setLoadingMessage("Shaking the creative dice...");
      try {
        const domains = await generateRandomDomains(apiKey, filters, Array.from(historyAiResults));
        const newUniqueDomains = domains.filter(d => !historyAiResults.has(d));
        setAiResults(newUniqueDomains);
        setHistoryAiResults(prev => new Set([...prev, ...newUniqueDomains]));
      } catch (e: any) {
        setAiError(e.message || "An unknown error occurred.");
      } finally {
        setIsAiLoading(false);
      }
    }
  }, [apiKey, myDomains, handleAiAction, historyAiResults, filters]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file && workerRef.current) {
      setListError(null);
      setMyDomains([]);
      setIsParsing(true);
      const reader = new FileReader();
      reader.onload = (e) => {
        if (typeof e.target?.result === 'string') {
          workerRef.current?.postMessage(e.target.result);
        } else {
          setListError("Could not read file content.");
          setIsParsing(false);
        }
      };
      reader.onerror = () => {
        setListError("Failed to read the file.");
        setIsParsing(false);
      };
      reader.readAsText(file);
    }
  };
  
  const handleModeSwitch = (newMode: AppMode) => {
    if (mode === 'ai' && newMode === 'list' && keywords.trim()) {
      setInputValue(keywords);
    }
    setIsFilterPanelVisible(newMode === 'ai');
    setBrandableResults(null);
    setMode(newMode);
  };

  const handleApplyListSearch = useCallback(() => {
    setActiveListSearchTerm(inputValue);
  }, [inputValue]);
  
  const clientFilteredListDomains = useMemo(() => {
    const lowercasedTerm = activeListSearchTerm.trim().toLowerCase();
    return myDomains.filter(domain => {
      if (lowercasedTerm && !domain.includes(lowercasedTerm)) return false;
      if (filters.excludeNumbersHyphens && (domain.includes('-') || /\d/.test(domain))) return false;
      const parts = domain.split('.');
      if (parts.length < 2) return false;
      const name = parts.slice(0, -1).join('.');
      const tld = parts[parts.length - 1];
      const allowedTlds = filters.tlds.split(',').map(tld => tld.trim().toLowerCase().replace('.', '')).filter(Boolean);
      if (allowedTlds.length > 0 && !allowedTlds.includes(tld)) return false;
      if (filters.minLength > 0 && name.length < filters.minLength) return false;
      if (filters.maxLength > 0 && name.length > filters.maxLength) return false;
      return true;
    });
  }, [myDomains, activeListSearchTerm, filters]);

  const clientFilteredAiDomains = useMemo(() => {
    const searchKeywords = activeAiKeywords.trim().toLowerCase().split(/[\s,]+/).filter(Boolean);
    return aiResults.filter(domain => {
      if (filters.excludeNumbersHyphens && (domain.includes('-') || /\d/.test(domain))) return false;
      const parts = domain.split('.');
      if (parts.length < 2) return false;
      const name = parts.slice(0, -1).join('.');
      const tld = parts[parts.length - 1];
      const allowedTlds = filters.tlds.split(',').map(tld => tld.trim().toLowerCase().replace('.', '')).filter(Boolean);
      if (allowedTlds.length > 0 && !allowedTlds.includes(tld)) return false;
      if (filters.minLength > 0 && name.length < filters.minLength) return false;
      if (filters.maxLength > 0 && name.length > filters.maxLength) return false;
      if (filters.keywordPosition !== 'any' && searchKeywords.length > 0) {
        if (filters.keywordPosition === 'start' && !searchKeywords.some(kw => name.startsWith(kw))) return false;
        if (filters.keywordPosition === 'end' && !searchKeywords.some(kw => name.endsWith(kw))) return false;
      }
      return true;
    });
  }, [aiResults, filters, activeAiKeywords]);
  
  useEffect(() => {
    if (mode !== 'list' || !filters.brandableOnly) {
      setBrandableResults(null);
      setIsBrandabilityLoading(false);
      return;
    }
    const sourceDomains = clientFilteredListDomains;
    const handleBrandabilityFilter = async () => {
      if (!apiKey) {
        setListError("An API key is required for the brandability filter.");
        setBrandableResults([]);
        setIsBrandabilityLoading(false);
        return;
      }
      setIsBrandabilityLoading(true);
      setListError(null);
      try {
        const results = await filterForBrandableDomains(apiKey, sourceDomains);
        setBrandableResults(results);
      } catch (e: any) {
        setListError(e.message || "An AI error occurred during brandability filtering.");
        setBrandableResults([]);
      } finally {
        setIsBrandabilityLoading(false);
      }
    };
    if (sourceDomains.length > 0) {
      handleBrandabilityFilter();
    } else {
      setBrandableResults([]);
      setIsBrandabilityLoading(false);
    }
  }, [clientFilteredListDomains, filters.brandableOnly, mode, apiKey]);

  const finalDomainsToDisplay = useMemo(() => {
    return filters.brandableOnly ? (brandableResults ?? []) : clientFilteredListDomains;
  }, [filters.brandableOnly, brandableResults, clientFilteredListDomains]);
  
  const handleFilterChange = (newFilters: Partial<FilterOptions>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };

  return (
    <div className="min-h-screen text-slate-200 font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <Header />
        <ApiKeyManager apiKey={apiKey} setApiKey={setApiKey} />
        <ModeSwitcher mode={mode} onSwitch={handleModeSwitch} />
        
        <main className="bg-slate-900/70 backdrop-blur-lg border border-slate-800/50 rounded-xl p-4 sm:p-6 shadow-2xl shadow-black/30 min-h-[400px]">
          {mode === 'ai' && (
            <div className="flex flex-col gap-6">
              <div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder={myDomains.length > 0 ? "Search keywords in your list..." : "e.g., saas, analytics, ai"}
                    className="flex-grow bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition"
                    disabled={isAiLoading}
                    onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                  />
                  <div className="flex gap-2 justify-center">
                    <button onClick={handleGenerate} disabled={isAiLoading || !apiKey || (myDomains.length > 0 && !keywords.trim())} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-indigo-600 text-white font-semibold px-5 py-3 rounded-lg hover:bg-indigo-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-all transform hover:scale-105">
                      <SparklesIcon className="w-5 h-5" />
                      <span>{myDomains.length > 0 ? 'Search' : 'Generate'}</span>
                    </button>
                    <button onClick={handleAiRandom} disabled={isAiLoading || !apiKey} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-pink-600 text-white font-semibold px-5 py-3 rounded-lg hover:bg-pink-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-all transform hover:scale-105">
                      <DiceIcon className="w-5 h-5" />
                      <span>Random</span>
                    </button>
                  </div>
                </div>
                {myDomains.length > 0 && !isAiLoading && (
                  <div className="text-center bg-slate-900/50 border border-indigo-500/30 p-3 rounded-lg animate-fade-in-up mt-4">
                    <p className="text-sm text-indigo-300 flex items-center justify-center gap-2">
                      <SearchIcon className="w-4 h-4" />
                      Searching within your uploaded list of {myDomains.length.toLocaleString()} domains.
                    </p>
                  </div>
                )}
              </div>
              
              <div className="flex flex-col gap-4 animate-fade-in-up">
                <div className="flex justify-between items-center">
                  <p className="text-sm text-slate-400">{aiResults.length > 0 && !isAiLoading ? `Showing ${clientFilteredAiDomains.length.toLocaleString()} results` : ' '}</p>
                  <button onClick={() => setIsFilterPanelVisible(v => !v)} className="flex items-center justify-center gap-2 bg-slate-700/80 text-white font-semibold px-4 py-2 rounded-lg hover:bg-slate-700 disabled:opacity-50 transition-colors">
                    <FilterIcon className="w-5 h-5" />
                    <span>{isFilterPanelVisible ? 'Hide' : 'Show'} Filters</span>
                  </button>
                </div>
                {isFilterPanelVisible && <FilterPanel filters={filters} onFilterChange={handleFilterChange} isListLoading={isAiLoading} mode={mode} myDomains={myDomains} apiKeyIsSet={!!apiKey} />}
              </div>

              <ResultsDisplay domains={clientFilteredAiDomains} isLoading={isAiLoading} loadingMessage={loadingMessage} error={aiError} emptyMessage={aiResults.length > 0 ? "No domains match your filters." : (myDomains.length > 0 ? "Enter keywords to search your list, or select 'Random'." : "Enter keywords or get random ideas to see domain suggestions.")} />
            </div>
          )}

          {mode === 'list' && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row gap-3 items-center">
                  <div className="relative flex-grow w-full">
                    <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <input type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleApplyListSearch()} placeholder={isParsing ? "Parsing file..." : (myDomains.length > 0 ? `Search in ${myDomains.length.toLocaleString()} domains...` : "Upload a list to search")} className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-12 pr-4 py-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition" disabled={isParsing || myDomains.length === 0} />
                  </div>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <button onClick={handleApplyListSearch} disabled={isParsing || myDomains.length === 0} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-indigo-600 text-white font-semibold px-5 py-3 rounded-lg hover:bg-indigo-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-all">
                      <SearchIcon className="w-5 h-5" />
                    </button>
                    <button onClick={() => setIsFilterPanelVisible(v => !v)} disabled={isParsing || myDomains.length === 0} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-slate-700/80 text-white font-semibold px-4 py-2 rounded-lg hover:bg-slate-700 disabled:opacity-50 transition-colors">
                      <FilterIcon className="w-5 h-5" />
                      <span>Filters</span>
                    </button>
                    <label className={`flex-1 sm:flex-none cursor-pointer flex items-center justify-center gap-2 bg-slate-700/80 text-white font-semibold px-5 py-3 rounded-lg hover:bg-slate-700 transition-colors ${isParsing ? 'opacity-50 cursor-not-allowed' : ''}`}>
                      <UploadIcon className="w-5 h-5"/>
                      <input type="file" accept=".csv,.txt" onChange={handleFileChange} className="hidden" disabled={isParsing} />
                    </label>
                  </div>
                </div>
                {isFilterPanelVisible && <FilterPanel filters={filters} onFilterChange={handleFilterChange} isListLoading={isParsing || isBrandabilityLoading} mode={mode} myDomains={myDomains} apiKeyIsSet={!!apiKey} />}
              </div>
              <ResultsDisplay domains={finalDomainsToDisplay} isLoading={isParsing || isBrandabilityLoading} loadingMessage={isParsing ? "Parsing your domain list..." : "Applying brandability filter..."} error={listError} emptyMessage={myDomains.length === 0 && !isParsing ? "Upload a .csv or .txt file with one domain per line." : "No domains match your search or filters."} />
            </div>
          )}
        </main>
        <footer className="text-center mt-8 text-slate-500 text-sm">
          <p>Powered by Gemini AI. Click a domain to check its availability on Porkbun.</p>
        </footer>
      </div>
    </div>
  );
};

export default App;