import { ChevronDown, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { COMMON_COUNTRIES, type CountryOption } from '../types';

interface SearchableCountryInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options?: CountryOption[];
  includeCommonCountries?: boolean;
  placeholder?: string;
  required?: boolean;
  className?: string;
  inputClassName?: string;
}

export function SearchableCountryInput({
  id,
  value,
  onChange,
  options,
  includeCommonCountries = true,
  placeholder = 'দেশ খুঁজুন বা সরাসরি লিখুন...',
  required = false,
  className = '',
  inputClassName = '',
}: SearchableCountryInputProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const mergedOptions = useMemo<CountryOption[]>(() => {
    const map = new Map<string, CountryOption>();
    for (const opt of options || []) {
      map.set(opt.nameBn.trim(), opt);
    }
    if (includeCommonCountries) {
      for (const opt of COMMON_COUNTRIES) {
        if (!map.has(opt.nameBn.trim())) {
          map.set(opt.nameBn.trim(), opt);
        }
      }
    }
    return Array.from(map.values());
  }, [options, includeCommonCountries]);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return mergedOptions;
    return mergedOptions.filter(
      (opt) =>
        opt.nameBn.toLowerCase().includes(q) ||
        opt.nameEn.toLowerCase().includes(q) ||
        (opt.region && opt.region.toLowerCase().includes(q))
    );
  }, [mergedOptions, value]);

  const exactMatchExists = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return true;
    return mergedOptions.some(
      (opt) => opt.nameBn.toLowerCase() === q || opt.nameEn.toLowerCase() === q
    );
  }, [mergedOptions, value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (nameBn: string) => {
    onChange(nameBn);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          required={required}
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          autoComplete="off"
          maxLength={80}
          className={`w-full h-10 pl-9 pr-14 bg-slate-50 border border-slate-300 rounded-lg text-sm text-[#0F172A] placeholder:text-slate-400 focus:bg-white focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 ${inputClassName}`}
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setOpen(true);
              }}
              aria-label="মুছে ফেলুন"
              className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-label="তালিকা খুলুন"
            className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {open && (
        <ul
          role="listbox"
          className="absolute z-30 left-0 right-0 mt-1.5 max-h-60 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg py-1 text-sm"
        >
          {filtered.map((opt) => (
            <li key={`${opt.nameBn}-${opt.nameEn}`}>
              <button
                type="button"
                role="option"
                aria-selected={value.trim() === opt.nameBn}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(opt.nameBn);
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer transition-colors"
              >
                <span className="font-medium text-[#0F172A]">{opt.nameBn}</span>
                <span className="text-xs text-slate-500 whitespace-nowrap">
                  {opt.defaultTransitCountry
                    ? `${opt.defaultTransitCountry} ভিসা`
                    : opt.noMedicalByDefault
                    ? 'মেডিকেল লাগে না'
                    : opt.nameEn}
                </span>
              </button>
            </li>
          ))}

          {!exactMatchExists && value.trim().length >= 2 && (
            <li className="border-t border-slate-100 mt-1 pt-1">
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(value.trim());
                }}
                className="w-full text-left px-3.5 py-2 text-[#0F766E] font-medium hover:bg-emerald-50 cursor-pointer"
              >
                সরাসরি ব্যবহার করুন: &ldquo;{value.trim()}&rdquo;
              </button>
            </li>
          )}

          {filtered.length === 0 && value.trim().length < 2 && (
            <li className="px-3.5 py-3 text-xs text-slate-500">
              কোনো দেশ পাওয়া যায়নি। সরাসরি দেশের নাম লিখুন।
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
