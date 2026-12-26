import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import type { AccommodationType, GenderRestriction } from '../types';
import { api, fileToDataUrl, formatUzs, pickText } from '../lib/api';
import { SmartImage } from '../components/ui/SmartImage';

const TOTAL_STEPS = 10;

const TYPES: AccommodationType[] = [
  'apartment',
  'shared_apartment',
  'private_room',
  'shared_room',
  'private_dormitory',
  'student_dormitory',
];

export function CreateListingPage() {
  const { lang, t, meta, user, navigate, toast } = useApp();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Form state
  const [type, setType] = useState<AccommodationType>('shared_apartment');
  const [citySlug, setCitySlug] = useState('toshkent');
  const [district, setDistrict] = useState('Yunusobod');
  const [address, setAddress] = useState('');
  const [nearUniversitySlug, setNearUniversitySlug] = useState('tatu');
  const [distanceKm, setDistanceKm] = useState(0.8);
  const [priceMonthlyUzs, setPriceMonthlyUzs] = useState(1500000);
  const [depositUzs, setDepositUzs] = useState(500000);
  const [utilitiesIncluded, setUtilitiesIncluded] = useState(true);
  const [rooms, setRooms] = useState(2);
  const [beds, setBeds] = useState(2);
  const [availableBeds, setAvailableBeds] = useState(2);
  const [areaSqm, setAreaSqm] = useState(52);
  const [floor, setFloor] = useState(3);
  const [totalFloors, setTotalFloors] = useState(9);
  const [genderRestriction, setGenderRestriction] = useState<GenderRestriction>('any');
  const [furnished, setFurnished] = useState(true);
  const [internet, setInternet] = useState(true);
  const [amenities, setAmenities] = useState<string[]>(['wifi', 'study_desk', 'washing_machine', 'kitchen']);
  const [titleUz, setTitleUz] = useState('');
  const [descriptionUz, setDescriptionUz] = useState('');
  const [ruleInput, setRuleInput] = useState('');
  const [rules, setRules] = useState<string[]>(['Ichkarida chekish taqiqlanadi']);
  const [images, setImages] = useState<string[]>(['/src/assets/images/apt_chilanzar_studio_1798273921407.jpg']);
  const [imgUrlInput, setImgUrlInput] = useState('');
  const [contactPhone, setContactPhone] = useState(user?.phone || '+998 ');
  const [contactTelegram, setContactTelegram] = useState('');
  const [availableFrom, setAvailableFrom] = useState(new Date().toISOString().slice(0, 10));

  if (!user || (user.role !== 'landlord' && user.role !== 'admin')) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">{t.create.title}</h1>
        <p className="text-sm text-[#94A3B8]">{t.create.landlordOnly}</p>
        <button
          type="button"
          onClick={() => navigate('/auth')}
          className="btn-primary-gradient rounded-xl px-6 py-2.5 text-sm font-semibold text-white"
        >
          {t.nav.login}
        </button>
      </div>
    );
  }

  const toggleAmenity = (key: string) => {
    setAmenities((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const res = await api<{ url: string }>('/api/upload', {
        method: 'POST',
        body: JSON.stringify({ dataUrl }),
      });
      setImages((prev) => [...prev, res.url]);
      toast('Image uploaded', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Upload error', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await api<{ listing: { id: string } }>('/api/accommodations', {
        method: 'POST',
        body: JSON.stringify({
          titleUz,
          descriptionUz,
          type,
          citySlug,
          district,
          address: address || `${district}, Toshkent`,
          nearUniversitySlug,
          distanceKm: Number(distanceKm),
          priceMonthlyUzs: Number(priceMonthlyUzs),
          depositUzs: Number(depositUzs),
          rooms: Number(rooms),
          beds: Number(beds),
          availableBeds: Number(availableBeds),
          areaSqm: Number(areaSqm),
          floor: Number(floor),
          totalFloors: Number(totalFloors),
          genderRestriction,
          furnished,
          internet,
          utilitiesIncluded,
          amenities,
          rules,
          availableFrom,
          images,
          contactPhone,
          contactTelegram,
        }),
      });
      toast(t.create.successMsg, 'success');
      navigate(`/listings/${res.listing.id}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Submission error', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const canProceed = () => {
    if (step === 2) return district.trim().length >= 2 && address.trim().length >= 4;
    if (step === 3) return priceMonthlyUzs >= 100000;
    if (step === 6) return titleUz.trim().length >= 5 && descriptionUz.trim().length >= 20;
    if (step === 7) return images.length >= 1;
    if (step === 8) return contactPhone.trim().length >= 7;
    return true;
  };

  return (
    <div className="relative z-10 mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-white">{t.create.title}</h1>
        <p className="mt-1.5 text-sm text-[#94A3B8]">{t.create.subtitle}</p>
        <div className="mt-5 flex items-center justify-between text-xs text-[#94A3B8] mb-2">
          <span>{t.create.stepLabel} {step} / {TOTAL_STEPS}</span>
          <span className="font-mono text-[#A78BFA] tabular-nums">{Math.round((step / TOTAL_STEPS) * 100)}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] transition-all duration-300"
            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
          />
        </div>
      </div>

      <motion.div
        key={step}
        initial={{ opacity: 0, x: 18 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="glass-card rounded-3xl p-6 sm:p-8 space-y-6"
      >
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-white">1. {t.search.type}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TYPES.map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => setType(tp)}
                  className={`rounded-xl border p-4 text-left text-sm font-semibold transition-all ${
                    type === tp
                      ? 'border-[#8B5CF6] bg-[#8B5CF6]/20 text-white'
                      : 'border-slate-400/15 bg-[#0E1424] text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {t.types[tp]}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-white">2. {t.detail.location}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.city}</label>
                <select value={citySlug} onChange={(e) => setCitySlug(e.target.value)} className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white">
                  {(meta?.cities || []).map((c) => <option key={c.id} value={c.slug}>{pickText(c.name, lang)}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1.5">District</label>
                <input value={district} onChange={(e) => setDistrict(e.target.value)} className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#94A3B8] mb-1.5">Address</label>
                <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Amir Temur ko‘chasi, 45" className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.university}</label>
                <select value={nearUniversitySlug} onChange={(e) => setNearUniversitySlug(e.target.value)} className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white">
                  {(meta?.universities || []).map((u) => <option key={u.id} value={u.slug}>{u.shortName}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.maxDistance}</label>
                <input type="number" step="0.1" min="0.1" value={distanceKm} onChange={(e) => setDistanceKm(Number(e.target.value))} className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm font-mono text-white" />
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-white">3. Price (UZS)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1.5">Monthly Price (UZS)</label>
                <input type="number" value={priceMonthlyUzs} onChange={(e) => setPriceMonthlyUzs(Number(e.target.value))} className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm font-mono text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1.5">{t.detail.deposit}</label>
                <input type="number" value={depositUzs} onChange={(e) => setDepositUzs(Number(e.target.value))} className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm font-mono text-white" />
              </div>
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1.5">{t.detail.availableFrom}</label>
                <input type="date" value={availableFrom} onChange={(e) => setAvailableFrom(e.target.value)} className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white" />
              </div>
            </div>
            <label className="flex items-center gap-2.5 text-sm text-[#CBD5E1]">
              <input type="checkbox" checked={utilitiesIncluded} onChange={(e) => setUtilitiesIncluded(e.target.checked)} className="h-4 w-4 accent-[#8B5CF6]" />
              <span>{t.labels.utilitiesIncluded}</span>
            </label>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-white">4. Rooms & Beds</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div><label className="block text-xs text-[#94A3B8] mb-1">Rooms</label><input type="number" min="1" value={rooms} onChange={(e) => setRooms(Number(e.target.value))} className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm font-mono text-white" /></div>
              <div><label className="block text-xs text-[#94A3B8] mb-1">Total Beds</label><input type="number" min="1" value={beds} onChange={(e) => setBeds(Number(e.target.value))} className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm font-mono text-white" /></div>
              <div><label className="block text-xs text-[#94A3B8] mb-1">Available Beds</label><input type="number" min="0" value={availableBeds} onChange={(e) => setAvailableBeds(Number(e.target.value))} className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm font-mono text-white" /></div>
              <div><label className="block text-xs text-[#94A3B8] mb-1">{t.detail.area} (m²)</label><input type="number" min="8" value={areaSqm} onChange={(e) => setAreaSqm(Number(e.target.value))} className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm font-mono text-white" /></div>
              <div><label className="block text-xs text-[#94A3B8] mb-1">{t.detail.floor}</label><input type="number" min="1" value={floor} onChange={(e) => setFloor(Number(e.target.value))} className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm font-mono text-white" /></div>
              <div><label className="block text-xs text-[#94A3B8] mb-1">Total Floors</label><input type="number" min="1" value={totalFloors} onChange={(e) => setTotalFloors(Number(e.target.value))} className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm font-mono text-white" /></div>
            </div>
            <div className="pt-2">
              <label className="block text-xs text-[#94A3B8] mb-1.5">{t.search.gender}</label>
              <select value={genderRestriction} onChange={(e) => setGenderRestriction(e.target.value as GenderRestriction)} className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-sm text-white">
                <option value="any">{t.labels.genderAny}</option>
                <option value="male">{t.labels.genderMale}</option>
                <option value="female">{t.labels.genderFemale}</option>
              </select>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-white">5. {t.detail.amenities}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {(meta?.amenities || []).map((a) => {
                const active = amenities.includes(a);
                return (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAmenity(a)}
                    className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#8B5CF6] bg-[#8B5CF6]/20 text-white'
                        : 'border-slate-400/15 bg-[#0E1424] text-[#94A3B8]'
                    }`}
                  >
                    <Check className={`h-3.5 w-3.5 ${active ? 'opacity-100 text-[#A78BFA]' : 'opacity-20'}`} />
                    {t.amenities[a] || a}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-6 pt-3">
              <label className="flex items-center gap-2 text-sm text-[#CBD5E1]"><input type="checkbox" checked={furnished} onChange={(e) => setFurnished(e.target.checked)} className="h-4 w-4 accent-[#8B5CF6]" /> {t.labels.furnished}</label>
              <label className="flex items-center gap-2 text-sm text-[#CBD5E1]"><input type="checkbox" checked={internet} onChange={(e) => setInternet(e.target.checked)} className="h-4 w-4 accent-[#8B5CF6]" /> {t.labels.internet}</label>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-white">6. {t.detail.description}</h2>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1.5">Title (min 5 chars)</label>
              <input value={titleUz} onChange={(e) => setTitleUz(e.target.value)} placeholder="Yunusobodda shinam 2 xonali kvartira" className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-4 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1.5">Description (min 20 chars)</label>
              <textarea rows={5} value={descriptionUz} onChange={(e) => setDescriptionUz(e.target.value)} placeholder="Universitetga masofa, sharoitlar va qulayliklar haqida batafsil..." className="w-full rounded-xl bg-[#0E1424] border border-slate-400/15 p-3.5 text-sm text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1.5">{t.detail.rules}</label>
              <div className="flex gap-2 mb-2">
                <input value={ruleInput} onChange={(e) => setRuleInput(e.target.value)} placeholder="Add house rule..." className="h-10 flex-1 rounded-lg bg-[#0E1424] border border-slate-400/15 px-3 text-xs text-white" />
                <button type="button" onClick={() => { if (ruleInput.trim()) { setRules((p) => [...p, ruleInput.trim()]); setRuleInput(''); } }} className="rounded-lg bg-[#8B5CF6] px-4 text-xs font-semibold text-white">Add</button>
              </div>
              <div className="space-y-1.5">
                {rules.map((r, i) => (
                  <div key={i} className="flex items-center justify-between text-xs text-[#CBD5E1] bg-white/[0.03] rounded-lg px-3 py-2">
                    <span>{r}</span>
                    <button type="button" onClick={() => setRules((p) => p.filter((_, idx) => idx !== i))} className="text-rose-300"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-white">7. Images</h2>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileUpload} className="hidden" />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-400/25 bg-[#0E1424]/70 py-8 text-sm text-[#CBD5E1] hover:border-[#8B5CF6]/60 transition-colors"
            >
              <Upload className="h-5 w-5 text-[#A78BFA]" />
              <span>{uploading ? t.labels.loading : t.create.uploadPhoto}</span>
            </button>
            <div className="flex gap-2">
              <input value={imgUrlInput} onChange={(e) => setImgUrlInput(e.target.value)} placeholder="https://..." className="h-10 flex-1 rounded-xl bg-[#0E1424] border border-slate-400/15 px-3 text-xs text-white" />
              <button type="button" onClick={() => { if (imgUrlInput.trim()) { setImages((p) => [...p, imgUrlInput.trim()]); setImgUrlInput(''); } }} className="rounded-xl bg-white/[0.08] px-4 text-xs font-semibold text-white">{t.create.addUrl}</button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {images.map((img, i) => (
                <div key={`${img}-${i}`} className="relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-400/15">
                  <SmartImage src={img} alt="Preview" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages((p) => p.filter((_, idx) => idx !== i))}
                    className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 8 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-white">8. Contact Information</h2>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1.5">{t.auth.phone}</label>
              <input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-4 text-sm font-mono text-white" />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1.5">Telegram (@username)</label>
              <input value={contactTelegram} onChange={(e) => setContactTelegram(e.target.value)} placeholder="@username" className="h-11 w-full rounded-xl bg-[#0E1424] border border-slate-400/15 px-4 text-sm text-white" />
            </div>
          </div>
        )}

        {step === 9 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-white">9. Preview</h2>
            <div className="overflow-hidden rounded-2xl border border-slate-400/15 bg-[#0E1424]">
              <div className="aspect-[16/9]">
                <SmartImage src={images[0]} alt={titleUz} className="h-full w-full object-cover" />
              </div>
              <div className="p-5 space-y-2">
                <div className="text-xs text-[#A78BFA] font-medium">{t.types[type]} · {district}</div>
                <h3 className="font-display text-xl font-bold text-white">{titleUz || 'Untitled'}</h3>
                <p className="text-sm text-[#94A3B8]">{descriptionUz}</p>
                <div className="font-mono text-lg font-bold text-white pt-2 tabular-nums">
                  {formatUzs(priceMonthlyUzs, lang)} {t.labels.perMonth}
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 10 && (
          <div className="py-6 text-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">10. {t.create.submitListing}</h2>
            <p className="text-sm text-[#94A3B8] max-w-md mx-auto">{t.create.subtitle}</p>
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmit}
              className="btn-primary-gradient rounded-xl px-8 py-3.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {submitting ? t.labels.loading : t.create.submitListing}
            </button>
          </div>
        )}

        {/* Navigation Controls */}
        <div className="flex items-center justify-between border-t border-slate-400/12 pt-5">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-400/15 px-4 py-2.5 text-sm text-[#CBD5E1] disabled:opacity-35"
          >
            <ArrowLeft className="h-4 w-4" />
            {t.labels.back}
          </button>
          {step < TOTAL_STEPS && (
            <button
              type="button"
              disabled={!canProceed()}
              onClick={() => setStep((s) => Math.min(TOTAL_STEPS, s + 1))}
              className="btn-primary-gradient inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
            >
              {t.labels.next}
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
