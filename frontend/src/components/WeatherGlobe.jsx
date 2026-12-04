import React, { useRef, useEffect } from 'react';
import Globe from 'react-globe.gl';

export default function WeatherGlobe({ points = [] }) {
  const globeRef = useRef();

  useEffect(() => {
    // Auto-rotate and set initial camera distance
    if (globeRef.current) {
      globeRef.current.controls().autoRotate = true;
      globeRef.current.controls().autoRotateSpeed = 0.6;
      globeRef.current.pointOfView({ altitude: 2.2 });
    }
  }, []);

  return (
    <div style={{ width: '100%', height: '500px' }}>
      <Globe
        ref={globeRef}
        globeImageUrl="//unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
        bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
        backgroundImageUrl="//unpkg.com/three-globe/example/img/night-sky.png"
        pointsData={points}
        pointAltitude="size"
        pointColor="color"
        pointLabel="label"
      />
    </div>
  );
}