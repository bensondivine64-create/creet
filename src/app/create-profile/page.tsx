'use client';
// flow-v1

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useRequireAnyAuth } from '@/contexts/useRequireAnyAuth';
import { updateProfile, uploadAvatar } from '@/lib/profile';
import { CATEGORIES } from '@/lib/categories';
import LoadingOverlay from '@/components/LoadingOverlay';
import CountryPicker from '@/components/CountryPicker';
import ImagePreviewSheet from '@/components/ImagePreviewSheet';
import {
  FlowShell,
  FloatField,
  FlowButton,
  FlowError,
  GroupLabel,
  GroupError,
  OptionCard,
  Chip,
} from '@/components/FlowUI';

const EXPERIENCE_LEVELS = ['New to freelancing', '1-3 years', '3-5 years', '5+ years'];
const PRIOR_WORK_OPTIONS = ['Worked for a company', 'Worked with freelance clients', 'Both', "Neither yet — I'm new"];
const STORE_TYPES = ['Individual seller', 'Small business', 'Registered company'];
const BUDGET_RANGES = ['Under ₦20,000', '₦20,000 - ₦100,000', '₦100,000 - ₦500,000', '₦500,000+'];

const SHIPPING_OPTIONS = [
  { value: 'Yes', title: 'Yes, I ship nationwide', desc: 'Buyers anywhere can order from you' },
  { value: 'No, local pickup/delivery only', title: 'No, local only', desc: 'Pickup or delivery in your area' },
];

const BUYER_INTENTS = [
  { value: 'Freelancers', title: 'Hire freelancers', desc: 'Find people for services and projects' },
  { value: 'Vendors', title: 'Shop from vendors', desc: 'Find products and trusted sellers' },
];

const BUYER_TYPES = [
  { value: 'Just looking for services', title: 'Just looking for services', desc: 'Hiring for myself or a small project' },
  { value: 'Recruiter — hiring for a company', title: "I'm a recruiter", desc: "Hiring for a company. You'll get a Recruiter badge." },
];

type StepId = 'about' | 'interests' | 'freelancer-exp' | 'freelancer-id' | 'vendor-store' | 'buyer-intent';

function Spinner() {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black">
      <span className="h-6 w-6 animate-spin-fast rounded-full border-2 border-white/20 border-t-white" />
    </div>
  );
}

export default function CreateProfilePage() {
  const { user, loading: authLoading } = useRequireAnyAuth();
  const { refreshUser } = useAuth();
  const router = useRouter();

  const [stepIndex, setStepIndex] = useState(0);
  const [showErrors, setShowErrors] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [prefilled, setPrefilled] = useState(false);

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [avatarReview, setAvatarReview] = useState<File | null>(null);

  const [shortBio, setShortBio] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [country, setCountry] = useState('');
  const [categories, setCategories] = useState<string[]>([]);

  const [experience, setExperience] = useState('');
  const [priorWorkType, setPriorWorkType] = useState('');
  const [priorWorkName, setPriorWorkName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [dob, setDob] = useState('');
  const [address, setAddress] = useState('');

  const [storeType, setStoreType] = useState('');
  const [shipsNationwide, setShipsNationwide] = useState('');
  const [businessName, setBusinessName] = useState('');

  const [buyerIntent, setBuyerIntent] = useState('');
  const [buyerFreelancerType, setBuyerFreelancerType] = useState('');
  const [budgetRange, setBudgetRange] = useState('');

  useEffect(() => {
    if (!user || prefilled) return;
    if (user.country) setCountry(user.country);
    if (user.full_name) setLegalName(user.full_name);
    if (user.date_of_birth) setDob(user.date_of_birth.slice(0, 10));
    setPrefilled(true);
  }, [user, prefilled]);

  const role = user?.role;

  const steps: StepId[] = useMemo(() => {
    if (role === 'freelancer') return ['about', 'interests', 'freelancer-exp', 'freelancer-id'];
    if (role === 'vendor') return ['about', 'interests', 'vendor-store'];
    return ['about', 'interests', 'buyer-intent'];
  }, [role]);

  const current = steps[Math.min(stepIndex, steps.length - 1)];
  const needsPriorWorkName = !!priorWorkType && priorWorkType !== "Neither yet — I'm new";

  const fe = {
    country: !country ? 'Choose your country' : '',
    categories: categories.length === 0 ? 'Pick at least one to continue' : '',
    experience: !experience ? 'Choose one' : '',
    priorWorkType: !priorWorkType ? 'Choose one' : '',
    priorWorkName: needsPriorWorkName && !priorWorkName.trim() ? 'This is required' : '',
    legalName: !legalName.trim() ? 'Enter your full legal name' : '',
    dob: !dob ? 'Enter your date of birth' : '',
    address: !address.trim() ? 'Enter your address' : '',
    storeType: !storeType ? 'Choose one' : '',
    shipsNationwide: !shipsNationwide ? 'Choose one' : '',
    businessName: !businessName.trim() ? 'Enter your business name' : '',
    buyerIntent: !buyerIntent ? 'Choose one' : '',
    buyerFreelancerType: buyerIntent === 'Freelancers' && !buyerFreelancerType ? 'Choose one' : '',
  };
  type FE = keyof typeof fe;

  const stepFields: Record<StepId, FE[]> = {
    about: ['country'],
    interests: ['categories'],
    'freelancer-exp': ['experience', 'priorWorkType', 'priorWorkName'],
    'freelancer-id': ['legalName', 'dob', 'address'],
    'vendor-store': ['storeType', 'shipsNationwide', 'businessName'],
    'buyer-intent': ['buyerIntent', 'buyerFreelancerType'],
  };

  const shown = (k: FE) => (showErrors ? fe[k] : '');
  const stepInvalid = (id: StepId) => stepFields[id].some((k) => !!fe[k]);

  function toggleCategory(cat: string) {
    setCategories((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));
  }

  function back() {
    setError('');
    setShowErrors(false);
    setStepIndex((i) => Math.max(0, i - 1));
  }

  async function finish() {
    setError('');
    setSaving(true);
    try {
      if (avatarFile) {
        try {
          await uploadAvatar(avatarFile);
        } catch {
          // non-fatal: setup continues even if the photo fails to upload
        }
      }

      const onboarding_extra: Record<string, string> = {};
      if (role === 'freelancer') {
        onboarding_extra.experience = experience;
        onboarding_extra.legal_name = legalName.trim();
        onboarding_extra.date_of_birth = dob;
        onboarding_extra.address = address.trim();
        onboarding_extra.prior_work_type = priorWorkType;
        if (needsPriorWorkName) onboarding_extra.prior_work_name = priorWorkName.trim();
      }
      if (role === 'vendor') {
        onboarding_extra.store_type = storeType;
        onboarding_extra.ships_nationwide = shipsNationwide;
        onboarding_extra.business_name = businessName.trim();
      }
      if (role === 'buyer') {
        if (budgetRange) onboarding_extra.budget_range = budgetRange;
        onboarding_extra.buyer_intent = buyerIntent;
        if (buyerIntent === 'Freelancers') onboarding_extra.buyer_freelancer_type = buyerFreelancerType;
      }

      await updateProfile({ bio, short_bio: shortBio, location, country, categories, onboarding_extra });
      await refreshUser();
      router.push('/browse');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile. Please try again.');
      setSaving(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (stepInvalid(current)) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    setError('');
    if (stepIndex < steps.length - 1) setStepIndex((i) => i + 1);
    else finish();
  }

  if (authLoading || !user) return <Spinner />;

  const lastStep = stepIndex >= steps.length - 1;

  const categoryTitle =
    role === 'freelancer' ? 'What services do you offer?' : role === 'vendor' ? 'What do you sell?' : 'What are you interested in?';

  const bioLabel =
    role === 'freelancer'
      ? 'Tell buyers about your skills'
      : role === 'vendor'
        ? 'Describe your store or what you sell'
        : 'What are you usually looking for?';

  const meta: Record<StepId, { title: string; subtitle: string }> = {
    about: { title: 'Set up your profile', subtitle: 'Add a photo and a few details so people know who you are.' },
    interests: { title: categoryTitle, subtitle: 'Pick all that apply. This shapes what you see on CREET.' },
    'freelancer-exp': { title: 'Your experience', subtitle: 'This helps buyers know what to expect from you.' },
    'freelancer-id': { title: 'Verify your details', subtitle: "Private. Only used to verify your account, never shown publicly." },
    'vendor-store': { title: 'About your store', subtitle: 'Tell buyers who they are buying from.' },
    'buyer-intent': { title: 'What brings you here?', subtitle: "We'll tailor your feed to match." },
  };

  return (
    <form onSubmit={onSubmit} noValidate>
      {saving && <LoadingOverlay label="Setting up your feed..." />}

      {avatarReview && (
        <ImagePreviewSheet
          file={avatarReview}
          lockAspect={1}
          round
          confirmLabel="Use as profile photo"
          onCancel={() => setAvatarReview(null)}
          onConfirm={(f) => {
            setAvatarFile(f);
            setAvatarPreview(URL.createObjectURL(f));
            setAvatarReview(null);
          }}
        />
      )}

      <FlowShell
        step={stepIndex}
        total={steps.length}
        title={meta[current].title}
        subtitle={meta[current].subtitle}
        onBack={stepIndex > 0 ? back : undefined}
        footer={<FlowButton loading={saving}>{lastStep ? 'Finish setup' : 'Continue'}</FlowButton>}
      >
        {error && <FlowError>{error}</FlowError>}

        {current === 'about' && (
          <>
            <div className="flex flex-col items-center pb-1">
              <label className="relative flex h-28 w-28 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-white/15 bg-mist active:scale-95 transition-transform">
                {avatarPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarPreview} alt="Your profile photo" className="h-full w-full object-cover" />
                ) : (
                  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="text-muted">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 8h3l2-3h6l2 3h3v11H4V8z" />
                    <circle cx="12" cy="13.5" r="3.5" />
                  </svg>
                )}
                <span className="absolute inset-x-0 bottom-0 bg-black/65 py-1.5 text-center text-[11px] font-semibold text-white">
                  {avatarPreview ? 'Change' : 'Add photo'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file && file.type.startsWith('image/')) setAvatarReview(file);
                  }}
                />
              </label>
              <p className="mt-2 text-xs text-muted">{avatarPreview ? 'Looking good!' : 'Optional. You can add one later.'}</p>
              {avatarPreview && (
                <button
                  type="button"
                  onClick={() => {
                    setAvatarFile(null);
                    setAvatarPreview('');
                  }}
                  className="mt-1 text-xs text-muted underline underline-offset-2"
                >
                  Remove photo
                </button>
              )}
            </div>

            <FloatField
              label="Headline"
              value={shortBio}
              onChange={(v) => setShortBio(v.slice(0, 150))}
              maxLength={150}
              showCounter
              hint="A short line shown on your profile"
            />
            <FloatField
              label={bioLabel}
              value={bio}
              onChange={setBio}
              multiline
              rows={3}
              hint="Private. Helps CREET match you with the right deals and feed."
            />
            <FloatField label="City or area" value={location} onChange={setLocation} autoComplete="address-level2" />

            <div>
              <p className="mb-1.5 px-1 text-xs font-medium text-muted">Country</p>
              <CountryPicker value={country} onChange={setCountry} />
              {shown('country') ? <GroupError>{shown('country')}</GroupError> : <p className="mt-1.5 px-1 text-xs text-muted">This sets your currency and what shows in your feed.</p>}
            </div>
          </>
        )}

        {current === 'interests' && (
          <>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <Chip key={cat} selected={categories.includes(cat)} onClick={() => toggleCategory(cat)}>
                  {cat}
                </Chip>
              ))}
            </div>
            <p className="px-1 text-xs text-muted">{categories.length === 0 ? 'Choose at least one' : `${categories.length} selected`}</p>
            <GroupError>{shown('categories')}</GroupError>
          </>
        )}

        {current === 'freelancer-exp' && (
          <>
            <GroupLabel>How much experience do you have?</GroupLabel>
            <div className="space-y-2.5" role="radiogroup">
              {EXPERIENCE_LEVELS.map((lvl) => (
                <OptionCard key={lvl} title={lvl} selected={experience === lvl} onClick={() => setExperience(lvl)} />
              ))}
            </div>
            <GroupError>{shown('experience')}</GroupError>

            <GroupLabel>Have you worked before?</GroupLabel>
            <div className="space-y-2.5" role="radiogroup">
              {PRIOR_WORK_OPTIONS.map((opt) => (
                <OptionCard key={opt} title={opt} selected={priorWorkType === opt} onClick={() => setPriorWorkType(opt)} />
              ))}
            </div>
            <GroupError>{shown('priorWorkType')}</GroupError>

            {needsPriorWorkName && (
              <FloatField
                label={priorWorkType === 'Worked with freelance clients' ? 'Name a client or two' : 'Company name'}
                value={priorWorkName}
                onChange={setPriorWorkName}
                error={shown('priorWorkName')}
              />
            )}
          </>
        )}

        {current === 'freelancer-id' && (
          <>
            <FloatField label="Full legal name" value={legalName} onChange={setLegalName} error={shown('legalName')} autoComplete="name" />
            <FloatField label="Date of birth" type="date" floated value={dob} onChange={setDob} error={shown('dob')} autoComplete="bday" />
            <FloatField label="Address" value={address} onChange={setAddress} error={shown('address')} autoComplete="street-address" hint="Street, city, state" />
          </>
        )}

        {current === 'vendor-store' && (
          <>
            <GroupLabel>What kind of seller are you?</GroupLabel>
            <div className="space-y-2.5" role="radiogroup">
              {STORE_TYPES.map((t) => (
                <OptionCard key={t} title={t} selected={storeType === t} onClick={() => setStoreType(t)} />
              ))}
            </div>
            <GroupError>{shown('storeType')}</GroupError>

            <GroupLabel>Do you ship nationwide?</GroupLabel>
            <div className="space-y-2.5" role="radiogroup">
              {SHIPPING_OPTIONS.map((o) => (
                <OptionCard key={o.value} title={o.title} desc={o.desc} selected={shipsNationwide === o.value} onClick={() => setShipsNationwide(o.value)} />
              ))}
            </div>
            <GroupError>{shown('shipsNationwide')}</GroupError>

            <FloatField label="Business name" value={businessName} onChange={setBusinessName} error={shown('businessName')} hint="Your store or business name" />
          </>
        )}

        {current === 'buyer-intent' && (
          <>
            <GroupLabel>I'm looking to...</GroupLabel>
            <div className="space-y-2.5" role="radiogroup">
              {BUYER_INTENTS.map((o) => (
                <OptionCard key={o.value} title={o.title} desc={o.desc} selected={buyerIntent === o.value} onClick={() => setBuyerIntent(o.value)} />
              ))}
            </div>
            <GroupError>{shown('buyerIntent')}</GroupError>

            {buyerIntent === 'Freelancers' && (
              <>
                <GroupLabel>Who are you hiring for?</GroupLabel>
                <div className="space-y-2.5" role="radiogroup">
                  {BUYER_TYPES.map((o) => (
                    <OptionCard key={o.value} title={o.title} desc={o.desc} selected={buyerFreelancerType === o.value} onClick={() => setBuyerFreelancerType(o.value)} />
                  ))}
                </div>
                <GroupError>{shown('buyerFreelancerType')}</GroupError>
              </>
            )}

            <GroupLabel hint="Optional">What's your typical budget?</GroupLabel>
            <div className="flex flex-wrap gap-2">
              {BUDGET_RANGES.map((r) => (
                <Chip key={r} selected={budgetRange === r} onClick={() => setBudgetRange(budgetRange === r ? '' : r)}>
                  {r}
                </Chip>
              ))}
            </div>
          </>
        )}
      </FlowShell>
    </form>
  );
}
