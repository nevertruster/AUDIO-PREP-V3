
import React from 'react';
import Card from '../common/Card';

interface LocationCardProps {
    location: string;
}

const LocationCard: React.FC<LocationCardProps> = ({ location }) => {
    const encodedLocation = encodeURIComponent(location);
    const mapSrc = `https://maps.google.com/maps?q=${encodedLocation}&t=&z=13&ie=UTF8&iwloc=&output=embed`;

    return (
        <Card>
            <h2 className="text-xl font-bold mb-4 text-primary">Location Preview</h2>
            {location ? (
                <div className="w-full h-64 bg-inner-component rounded-md overflow-hidden">
                    <iframe
                        width="100%"
                        height="100%"
                        style={{ border: 0 }}
                        loading="lazy"
                        allowFullScreen
                        referrerPolicy="no-referrer-when-downgrade"
                        src={mapSrc}
                        title={`Map of ${location}`}
                    ></iframe>
                </div>
            ) : (
                <div className="w-full h-64 flex items-center justify-center bg-inner-component rounded-md">
                    <p className="text-secondary">Enter a location to see a map preview.</p>
                </div>
            )}
        </Card>
    );
};

export default LocationCard;
