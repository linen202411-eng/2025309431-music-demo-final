export const tracks = [
  {
    id: 't-small-steps',
    title: 'Small Steps',
    artist: 'MUSIC MAP',
    cover: '/static/images/morning.png',
    audio: '/static/audio/small-steps.mp3',
    duration: 18
  },
  {
    id: 't-night-flight',
    title: 'Night Flight',
    artist: 'MUSIC MAP',
    cover: '/static/images/night.png',
    audio: '/static/audio/night-flight.mp3',
    duration: 8
  },
  {
    id: 't-slow-walk',
    title: 'Slow Walk',
    artist: 'MUSIC MAP',
    cover: '/static/images/forest.png',
    audio: '/static/audio/slow-walk.mp3',
    duration: 7
  }
]

export const playlists = [
  {
    id: 'pl-morning',
    title: '晨读能量站',
    description: '轻快节拍，适合早读与通勤。',
    cover: '/static/images/morning.png',
    trackIds: ['t-small-steps', 't-night-flight']
  },
  {
    id: 'pl-library',
    title: '图书馆轻声区',
    description: '低音量环境，保持专注。',
    cover: '/static/images/night.png',
    trackIds: ['t-night-flight']
  },
  {
    id: 'pl-forest',
    title: '林荫慢走线',
    description: '适合傍晚散步和放松。',
    cover: '/static/images/forest.png',
    trackIds: ['t-slow-walk', 't-small-steps']
  }
]

export const mapPlaces = [
  {
    markerId: 1,
    id: 'place-morning',
    name: '晨读能量站',
    address: '图书馆东侧广场',
    latitude: 26.0745,
    longitude: 119.2965,
    playlistId: 'pl-morning'
  },
  {
    markerId: 2,
    id: 'place-library',
    name: '图书馆轻声区',
    address: '图书馆三层自习区',
    latitude: 26.0715,
    longitude: 119.2985,
    playlistId: 'pl-library'
  },
  {
    markerId: 3,
    id: 'place-forest',
    name: '林荫慢走线',
    address: '校园林荫道',
    latitude: 26.0765,
    longitude: 119.3010,
    playlistId: 'pl-forest'
  }
]

export function findTrackById(id) {
  return tracks.find(track => track.id === id) || null
}

export function getPlaylistTracks(playlist) {
  if (!playlist) {
    return []
  }
  return playlist.trackIds
    .map(id => findTrackById(id))
    .filter(track => track)
}
