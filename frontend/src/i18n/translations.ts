import type { Language } from '../types'

type TranslationKeys = {
  nav_home: string
  nav_dashboard: string
  nav_assistant: string
  nav_routine: string
  nav_indoor: string
  nav_calculator: string
  nav_map: string
  nav_community: string
  nav_profile: string
  nav_about: string
  tagline: string
  hero_cta_dashboard: string
  hero_cta_assistant: string
  search_placeholder: string
  use_my_location: string
  current_aqi: string
  modeled_estimate: string
  dominant_pollutant: string
  hourly_forecast: string
  historical_trends: string
  health_recommendations: string
  retry: string
  loading: string
  ask_assistant: string
  generate_routine: string
  calculate_impact: string
  save_profile: string
}

const translations: Record<Language, TranslationKeys> = {
  en: {
    nav_home: 'Home',
    nav_dashboard: 'Dashboard',
    nav_assistant: 'AI Assistant',
    nav_routine: 'Routine Planner',
    nav_indoor: 'Indoor Advisor',
    nav_calculator: 'Impact Calculator',
    nav_map: 'Air Quality Map',
    nav_community: 'Community',
    nav_profile: 'Profile',
    nav_about: 'About',
    tagline: 'Breathe Smarter. Live Cleaner.',
    hero_cta_dashboard: 'Explore Live Air Quality',
    hero_cta_assistant: 'Ask Gemini Assistant',
    search_placeholder: 'Search city or neighbourhood (e.g., New Delhi, Bengaluru)...',
    use_my_location: 'Use My Location',
    current_aqi: 'Current Air Quality Index',
    modeled_estimate: 'Modeled Estimate (not a physical station)',
    dominant_pollutant: 'Dominant Pollutant',
    hourly_forecast: '24-Hour Air Quality Forecast',
    historical_trends: 'Recent 24-Hour Trend',
    health_recommendations: 'Health Guidance',
    retry: 'Retry',
    loading: 'Loading...',
    ask_assistant: 'Ask AirWise AI',
    generate_routine: 'Generate Daily Routine',
    calculate_impact: 'Calculate Emission Impact',
    save_profile: 'Save Profile',
  },
  hi: {
    nav_home: 'होम',
    nav_dashboard: 'डैशबोर्ड',
    nav_assistant: 'AI सहायक',
    nav_routine: 'दैनिक योजना',
    nav_indoor: 'इनडोर सलाहकार',
    nav_calculator: 'प्रभाव कैलकुलेटर',
    nav_map: 'वायु गुणवत्ता मानचित्र',
    nav_community: 'समुदाय',
    nav_profile: 'प्रोफ़ाइल',
    nav_about: 'जानकारी',
    tagline: 'स्मार्ट सांस लें। स्वच्छ जीवन जिएं।',
    hero_cta_dashboard: 'लाइव वायु गुणवत्ता देखें',
    hero_cta_assistant: 'जेमिनी सहायक से पूछें',
    search_placeholder: 'शहर या क्षेत्र खोजें (जैसे नई दिल्ली, बेंगलुरु)...',
    use_my_location: 'मेरा स्थान उपयोग करें',
    current_aqi: 'वर्तमान वायु गुणवत्ता सूचकांक',
    modeled_estimate: 'मॉडल्ड अनुमान (भौतिक स्टेशन नहीं)',
    dominant_pollutant: 'प्रमुख प्रदूषक',
    hourly_forecast: '24-घंटे का पूर्वानुमान',
    historical_trends: 'पिछले 24 घंटे का रुझान',
    health_recommendations: 'स्वास्थ्य मार्गदर्शन',
    retry: 'पुनः प्रयास करें',
    loading: 'लोड हो रहा है...',
    ask_assistant: 'AirWise AI से पूछें',
    generate_routine: 'दैनिक दिनचर्या बनाएं',
    calculate_impact: 'उत्सर्जन प्रभाव की गणना करें',
    save_profile: 'प्रोफ़ाइल सहेजें',
  },
  te: {
    nav_home: 'హోమ్',
    nav_dashboard: 'డాష్‌బోర్డ్',
    nav_assistant: 'AI సహాయకుడు',
    nav_routine: 'రోజువారీ ప్రణాళిక',
    nav_indoor: 'ఇండోర్ సలహాదారు',
    nav_calculator: 'ప్రభావ కాలిక్యులేటర్',
    nav_map: 'గాలి నాణ్యత మ్యాప్',
    nav_community: 'కమ్యూనిటీ',
    nav_profile: 'ప్రొఫైల్',
    nav_about: 'గురించి',
    tagline: 'తెలివిగా శ్వాసించండి. స్వచ్ఛంగా జీవించండి.',
    hero_cta_dashboard: 'లైవ్ గాలి నాణ్యత చూడండి',
    hero_cta_assistant: 'జెమిని సహాయకుడిని అడగండి',
    search_placeholder: 'నగరం లేదా ప్రాంతాన్ని శోధించండి (ఉదా. హైదరాబాద్, ఢిల్లీ)...',
    use_my_location: 'నా స్థానాన్ని ఉపయోగించండి',
    current_aqi: 'ప్రస్తుత గాలి నాణ్యత సూచిక',
    modeled_estimate: 'మోడల్ అంచనా (భౌతిక స్టేషన్ కాదు)',
    dominant_pollutant: 'ప్రధాన కాలుష్య కారకం',
    hourly_forecast: '24-గంటల అంచనా',
    historical_trends: 'గత 24 గంటల ధోరణి',
    health_recommendations: 'ఆరోగ్య సూచనలు',
    retry: 'మళ్లీ ప్రయత్నించండి',
    loading: 'లోడ్ అవుతోంది...',
    ask_assistant: 'AirWise AI ని అడగండి',
    generate_routine: 'రోజువారీ దినచర్య రూపొందించండి',
    calculate_impact: 'ఉద్గార ప్రభావాన్ని లెక్కించండి',
    save_profile: 'ప్రొఫైల్ సేవ్ చేయండి',
  },
  ta: {
    nav_home: 'முகப்பு',
    nav_dashboard: 'டாஷ்போர்டு',
    nav_assistant: 'AI உதவியாளர்',
    nav_routine: 'தினசரி திட்டம்',
    nav_indoor: 'உட்புற ஆலோசகர்',
    nav_calculator: 'தாக்கக் கணிப்பான்',
    nav_map: 'காற்று தர வரைபடம்',
    nav_community: 'சமூகம்',
    nav_profile: 'சுயவிவரம்',
    nav_about: 'பற்றி',
    tagline: 'புத்திசாலித்தனமாக சுவாசிக்கவும். தூய்மையாக வாழவும்.',
    hero_cta_dashboard: 'நேரலை காற்று தரத்தைக் காண்க',
    hero_cta_assistant: 'ஜெமினி உதவியாளரிடம் கேளுங்கள்',
    search_placeholder: 'நகரம் அல்லது பகுதியைத் தேடுங்கள் (எ.கா. சென்னை, டெல்லி)...',
    use_my_location: 'என் இருப்பிடத்தைப் பயன்படுத்து',
    current_aqi: 'தற்போதைய காற்று தரக் குறியீடு',
    modeled_estimate: 'மாதிரி மதிப்பீடு (நேரடி நிலையம் அல்ல)',
    dominant_pollutant: 'முதன்மை மாசுபடுத்தி',
    hourly_forecast: '24-மணி நேர முன்னறிவிப்பு',
    historical_trends: 'கடந்த 24 மணி நேர போக்கு',
    health_recommendations: 'சுகாதார வழிகாட்டுதல்',
    retry: 'மீண்டும் முயற்சிக்கவும்',
    loading: 'ஏற்றுகிறது...',
    ask_assistant: 'AirWise AI இடம் கேளுங்கள்',
    generate_routine: 'தினசரி அட்டவணையை உருவாக்கு',
    calculate_impact: 'உமிழ்வு தாக்கத்தைக் கணக்கிடு',
    save_profile: 'சுயவிவரத்தைச் சேமி',
  },
}

export function getTranslations(lang: Language): TranslationKeys {
  return translations[lang] || translations.en
}
