'use client';

import React, { useState, useEffect } from 'react';
import { getSimilarConferences } from '@/app/getSimilarConferences';
import ConferenceCard from './ConferenceCard';

const SimilarConferencesSection: React.FC = () => {
  const [conferenceEvents, setConferenceEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchConferences();
  }, []);

  const fetchConferences = async () => {
    try {
      setLoading(true);
      setError(null);

      console.log('🔍 Fetching similar conferences...');

      const response = await getSimilarConferences('nursing');

      console.log("API response:", response);
      setConferenceEvents(response || []);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching conferences:', err);
      setError('An error occurred while fetching conferences');
      setLoading(false);
    }
  };

  if (loading) {
    return <p>Loading conferences...</p>;
  }

  if (error) {
    return <p>Error loading conferences</p>;
  }

  if (conferenceEvents.length === 0) {
    return <p>No conferences found</p>;
  }

  return (
    <section className="py-10 sm:py-14 md:py-16 bg-white">
        <h2 className="text-center text-orange-500 font-bold text-2xl sm:text-3xl lg:text-4xl tracking-wide uppercase mb-4 sm:mb-6 block">
              Ongoing Conferences
        </h2>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {conferenceEvents.
            filter((event) => !event.conferenceImageUrl?.includes(process.env.NEXT_PUBLIC_BASE_URL)).
            map((event) => (
              <ConferenceCard key={event._id} event={event} />
            ))}
          </div>
        </div>
    </section>
  );
};

export default SimilarConferencesSection;