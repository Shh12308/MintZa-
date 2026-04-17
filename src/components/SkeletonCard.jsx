const SkeletonCard = React.memo(() => {
  // Initialize with static values to ensure Server/Client match
  const [widthTitle, setWidthTitle] = useState('70%');
  const [widthMeta, setWidthMeta] = useState('40%');

  // Randomize widths only after the component mounts in the browser
  useEffect(() => {
    setWidthTitle(`${Math.floor(Math.random() * (95 - 70 + 1) + 70)}%`);
    setWidthMeta(`${Math.floor(Math.random() * (60 - 30 + 1) + 30)}%`);
  }, []);
  
  return (
    <div className="video-card" style={{ pointerEvents: 'none' }}>
      <div className="thumbnail-wrapper skeleton-loading">
        <div className="skeleton-block skeleton-img"></div>
      </div>
      <div className="video-meta">
        <div className="channel-avatar skeleton-avatar">
           <div className="skeleton-block skeleton-circle"></div>
        </div>
        <div className="video-info">
          <div className="skeleton-block skeleton-title" style={{ width: widthTitle }}></div>
          <div className="skeleton-block skeleton-text" style={{ width: widthMeta }}></div>
          <div className="skeleton-block skeleton-text" style={{ width: '40%' }}></div>
        </div>
      </div>
    </div>
  );
});
