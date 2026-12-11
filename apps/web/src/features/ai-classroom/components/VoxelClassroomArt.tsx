import React from "react";

export const VoxelClassroomScene: React.FC<{ className?: string }> = ({ className = "" }) => (
  <svg
    viewBox="0 0 320 210"
    className={className}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="Voxel-style CODYSSEY AI Classroom illustration"
  >
    {/* Floor isometric tiles */}
    <polygon points="160,185 35,135 160,85 285,135" fill="#FDE2C4" stroke="#1A1A2E" strokeWidth="3" />
    <polygon points="160,185 35,135 35,152 160,202" fill="#F6C296" stroke="#1A1A2E" strokeWidth="3" />
    <polygon points="160,185 285,135 285,152 160,202" fill="#E8A979" stroke="#1A1A2E" strokeWidth="3" />

    {/* Chalkboard voxel block */}
    <polygon points="95,48 225,18 225,84 95,114" fill="#2A6F5B" stroke="#1A1A2E" strokeWidth="3" />
    <polygon points="95,48 225,18 218,12 88,42" fill="#9E6F4E" stroke="#1A1A2E" strokeWidth="2.5" />
    {/* Chalk equations & decorator symbol */}
    <text x="115" y="76" fill="#FFFDF9" fontSize="13" fontFamily="monospace" fontWeight="bold" transform="skewY(-13)">
      @decor(fn)
    </text>
    <text x="118" y="96" fill="#FFE66D" fontSize="10" fontFamily="monospace" transform="skewY(-13)">
      fn -&gt; wrap()
    </text>

    {/* Student Voxel Desk */}
    <polygon points="155,148 102,126 155,104 208,126" fill="#FFE66D" stroke="#1A1A2E" strokeWidth="3" />
    <polygon points="155,148 102,126 102,140 155,162" fill="#F4C944" stroke="#1A1A2E" strokeWidth="3" />
    <polygon points="155,148 208,126 208,140 155,162" fill="#DFA928" stroke="#1A1A2E" strokeWidth="3" />

    {/* Open Voxel Notebook on Desk */}
    <polygon points="155,136 126,124 155,112 184,124" fill="#FFFDF9" stroke="#1A1A2E" strokeWidth="2.5" />
    <line x1="155" y1="112" x2="155" y2="136" stroke="#1A1A2E" strokeWidth="2" />

    {/* Floating Mint Knowledge Cube */}
    <g className="animate-float-voxel">
      <polygon points="56,66 36,56 56,46 76,56" fill="#C8F7DC" stroke="#1A1A2E" strokeWidth="2.5" />
      <polygon points="56,66 36,56 36,78 56,88" fill="#86E3B3" stroke="#1A1A2E" strokeWidth="2.5" />
      <polygon points="56,66 76,56 76,78 56,88" fill="#52C48D" stroke="#1A1A2E" strokeWidth="2.5" />
    </g>

    {/* Floating Lavender AI Gem */}
    <g className="animate-float-voxel" style={{ animationDelay: "1.1s" }}>
      <polygon points="264,62 246,53 264,44 282,53" fill="#E4D9FF" stroke="#1A1A2E" strokeWidth="2.5" />
      <polygon points="264,62 246,53 246,74 264,83" fill="#C6B1FF" stroke="#1A1A2E" strokeWidth="2.5" />
      <polygon points="264,62 282,53 282,74 264,83" fill="#9E7EFF" stroke="#1A1A2E" strokeWidth="2.5" />
    </g>

    {/* Coral Pixel Sparkles */}
    <rect x="242" y="102" width="10" height="10" fill="#FFB5A7" stroke="#1A1A2E" strokeWidth="2" />
    <rect x="66" y="105" width="8" height="8" fill="#FFE66D" stroke="#1A1A2E" strokeWidth="2" />
  </svg>
);

export const PixelSparkBadge: React.FC<{ label: string; color?: string }> = ({
  label,
  color = "bg-[#FFE66D]",
}) => (
  <span
    className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold uppercase tracking-wider border-2 border-[#1A1A2E] rounded-lg shadow-[2px_2px_0px_#1A1A2E] ${color}`}
  >
    <span className="w-2 h-2 bg-[#1A1A2E] inline-block" />
    {label}
  </span>
);
