'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { PosterPresenter, PosterPresentersApiResponse } from '@/app/types/posterPresenters';

interface PosterPresentersSettings {
  showPosterPresenters: boolean;
  sectionTitle: string;
  sectionDescription?: string;
  navigationLabel: string;
  showOnHomepage: boolean;
  homepageDisplayLimit: number;
}

interface FeaturedPosterPresentersSectionProps {
  settings?: PosterPresentersSettings | null;
}

interface PosterPresenterCardProps {
  presenter: PosterPresenter;
  onViewProfile: (presenter: PosterPresenter) => void;
}

const PosterPresenterCard: React.FC<PosterPresenterCardProps> = ({ presenter, onViewProfile }) => {
  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden group">
      <div className="relative">
        {presenter.profileImageUrl ? (
          <Image
            src={presenter.profileImageUrl}
            alt={presenter.name}
            width={300}
            height={400}
            className="w-full h-48 sm:h-56 lg:h-80 object-cover object-top group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-48 sm:h-56 lg:h-80 bg-gradient-to-br from-purple-100 to-purple-200 flex items-center justify-center">
            <div className="w-16 h-16 bg-purple-500 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-xl">
                {presenter.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="p-3 sm:p-4">
        <h3 className="font-bold text-sm sm:text-lg text-gray-900 mb-2 line-clamp-2">
          {presenter.name}
        </h3>

        {/* Presenter Tags */}
        <div className="flex flex-wrap gap-1 sm:gap-2 mb-2 sm:mb-3">
          <span className="bg-purple-500 text-white px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-xs font-semibold">
            Poster Presenter
          </span>
          {presenter.isFeatured && (
            <span className="bg-yellow-500 text-white px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-xs font-semibold">
              Featured
            </span>
          )}
        </div>

        <p className="text-gray-600 text-xs sm:text-sm mb-3 sm:mb-4 line-clamp-2">
          {presenter.institution}
        </p>

        <button
          onClick={() => onViewProfile(presenter)}
          className="w-full bg-purple-500 hover:bg-purple-600 text-white py-1.5 sm:py-2 px-3 sm:px-4 rounded-lg transition-colors duration-300 text-xs sm:text-sm font-medium"
        >
          View Profile
        </button>
      </div>
    </div>
  );
};

const FeaturedPosterPresentersSection: React.FC<FeaturedPosterPresentersSectionProps> = ({ settings }) => {
  const [presenters, setPresenters] = useState<PosterPresenter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPresenter, setSelectedPresenter] = useState<PosterPresenter | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  console.log('📋 FeaturedPosterPresentersSection component rendered');
  console.log('📋 Settings:', settings);

  useEffect(() => {
    fetchPresenters();
  }, []);

  const fetchPresenters = async () => {
    try {
      setLoading(true);
      console.log('📋 Fetching poster presenters for Featured Poster Presenters section...');

      const response = await fetch('/api/poster-presenters?isFeatured=true');
      const result: PosterPresentersApiResponse = await response.json();

      if (result.success) {
        // Apply homepage display limit if settings are available
        const limit = settings?.homepageDisplayLimit || 6;
        const limitedData = result.data.slice(0, limit);
        setPresenters(limitedData);
        console.log(`✅ Loaded ${limitedData.length} featured poster presenters for homepage (limit: ${limit})`);
      } else {
        setError(result.error || 'Failed to fetch poster presenters');
        console.error('❌ API error:', result.error);
      }
    } catch (err) {
      const errorMessage = 'An error occurred while fetching poster presenters';
      setError(errorMessage);
      console.error('❌ Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewProfile = (presenter: PosterPresenter) => {
    setSelectedPresenter(presenter);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedPresenter(null);
  };

  if (loading) {
    return (
      <section className="py-8 md:py-12 lg:py-16 bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading poster presenters...</p>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-6 sm:py-8 md:py-12 lg:py-16 bg-blue-50">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={fetchPresenters}
              className="bg-purple-500 hover:bg-purple-600 text-white px-6 py-2 rounded transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Don't render the section if there are no featured presenters
  if (presenters.length === 0) {
    console.log('ℹ️ No featured poster presenters found, hiding Featured Poster Presenters section');
    return null;
  }

  // Get section title from settings or use default
  const sectionTitle = settings?.sectionTitle || 'Poster Presenters';
  const titleParts = sectionTitle.split(' ');
  const lastWord = titleParts.pop() || 'Presenters';
  const firstPart = titleParts.join(' ');

  return (
    <>
      <section className="py-4 sm:py-6 md:py-12 lg:py-16 bg-blue-50">
        <div className="container mx-auto px-4">
          {/* Section Header */}
          <div className="text-center mb-4 sm:mb-8">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-gray-900 mb-0 leading-tight">
              {firstPart && <>{firstPart} </>}<span className="text-purple-500">{lastWord}</span>
            </h2>
            {settings?.sectionDescription && (
              <p className="text-gray-600 mt-2 text-sm sm:text-base max-w-3xl mx-auto">
                {settings.sectionDescription}
              </p>
            )}
          </div>

          {/* Presenters Grid - 2 columns on mobile, 3-4 columns on larger screens - ULTRA COMPACT */}
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 lg:gap-4 mb-4">
            {presenters.map((presenter) => (
              <PosterPresenterCard
                key={presenter._id}
                presenter={presenter}
                onViewProfile={handleViewProfile}
              />
            ))}
          </div>

          {/* View All Button */}
          <div className="text-center mt-12">
            <a
              href="/poster-presenters"
              className="inline-flex items-center bg-purple-500 hover:bg-purple-600 text-white font-semibold py-3 px-8 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl"
            >
              View All Poster Presenters
              <svg className="ml-2 w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </a>
          </div>
        </div>
      </section>

      {/* Presenter Modal */}
      {isModalOpen && selectedPresenter && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 pt-24 z-[99999]">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-2xl font-bold text-gray-900">{selectedPresenter.name}</h2>
                <button
                  onClick={closeModal}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  ×
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-1">
                  {selectedPresenter.profileImageUrl ? (
                    <Image
                      src={selectedPresenter.profileImageUrl}
                      alt={selectedPresenter.name}
                      width={300}
                      height={300}
                      className="w-full h-auto rounded-lg"
                    />
                  ) : (
                    <div className="w-full h-64 bg-gradient-to-br from-purple-100 to-purple-200 rounded-lg flex items-center justify-center">
                      <div className="w-20 h-20 bg-purple-500 rounded-full flex items-center justify-center">
                        <span className="text-white font-bold text-2xl">
                          {selectedPresenter.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="md:col-span-2">
                  <p className="text-purple-600 font-medium mb-2">{selectedPresenter.title}</p>
                  <p className="text-gray-600 mb-4">{selectedPresenter.institution}</p>
                  
                  {selectedPresenter.posterTitle && (
                    <div className="mb-4">
                      <h4 className="font-semibold text-gray-900 mb-1">Poster Title:</h4>
                      <p className="text-gray-700">{selectedPresenter.posterTitle}</p>
                    </div>
                  )}
                  
                  {selectedPresenter.researchArea && (
                    <div className="mb-4">
                      <h4 className="font-semibold text-gray-900 mb-1">Research Area:</h4>
                      <p className="text-gray-700">{selectedPresenter.researchArea}</p>
                    </div>
                  )}
                  
                  <div className="mb-4">
                    <h4 className="font-semibold text-gray-900 mb-2">Biography:</h4>
                    <p className="text-gray-700 leading-relaxed">{selectedPresenter.bio}</p>
                  </div>
                  
                  {selectedPresenter.posterAbstract && (
                    <div className="mb-4">
                      <h4 className="font-semibold text-gray-900 mb-2">Poster Abstract:</h4>
                      <p className="text-gray-700 leading-relaxed">{selectedPresenter.posterAbstract}</p>
                    </div>
                  )}

                  {selectedPresenter.keywords && selectedPresenter.keywords.length > 0 && (
                    <div className="mb-4">
                      <h4 className="font-semibold text-gray-900 mb-2">Keywords:</h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedPresenter.keywords.map((keyword, index) => (
                          <span key={index} className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm">
                            {keyword}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default FeaturedPosterPresentersSection;

