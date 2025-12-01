import { useTranslation } from 'react-i18next';
import { Globe, Check } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';

const Settings = () => {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language;

  const changeLanguage = (lang: string) => {
    i18n.changeLanguage(lang);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-4xl mx-auto py-8 px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          {t('settings.title')}
        </h1>

        {/* Language Settings */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center mb-4">
            <Globe className="w-6 h-6 text-blue-600 mr-3" />
            <h2 className="text-xl font-semibold text-gray-900">
              {t('settings.language')}
            </h2>
          </div>

          <p className="text-gray-600 mb-4">
            {t('settings.selectLanguage')}
          </p>

          <div className="space-y-3">
            {/* English Option */}
            <button
              onClick={() => changeLanguage('en')}
              className={`w-full flex items-center justify-between p-4 rounded-lg border-2 transition-all ${
                currentLang === 'en'
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center">
                <span className="text-2xl mr-3">🇬🇧</span>
                <div className="text-left">
                  <div className="font-medium text-gray-900">
                    English
                  </div>
                  <div className="text-sm text-gray-500">English</div>
                </div>
              </div>
              {currentLang === 'en' && (
                <Check className="w-6 h-6 text-blue-600" />
              )}
            </button>

            {/* Farsi Option */}
            <button
              onClick={() => changeLanguage('fa')}
              className={`w-full flex items-center justify-between p-4 rounded-lg border-2 transition-all ${
                currentLang === 'fa'
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center">
                <span className="text-2xl mr-3">🇮🇷</span>
                <div className="text-left">
                  <div className="font-medium text-gray-900">
                    فارسی
                  </div>
                  <div className="text-sm text-gray-500">Farsi</div>
                </div>
              </div>
              {currentLang === 'fa' && (
                <Check className="w-6 h-6 text-blue-600" />
              )}
            </button>
          </div>
        </div>

        {/* Success Message */}
        <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-800 text-center">
            {t('settings.settingsSaved')}
          </p>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Settings;
