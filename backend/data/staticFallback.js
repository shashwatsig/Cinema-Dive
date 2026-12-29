// Static fallback data — used when TMDB API is temporarily unreachable or rate-limited
const STATIC_TRENDING_MOVIES = [
  {
    id: 27205,
    title: 'Inception',
    overview: 'A thief who steals corporate secrets through dream-sharing technology is given the inverse task of planting an idea into the mind of a CEO.',
    poster_path: '/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg',
    backdrop_path: '/8ZTVqvKDQ8emSGUEMjsS4yHAwrp.jpg',
    vote_average: 8.4,
    release_date: '2010-07-16',
    genre_ids: [28, 878, 12],
    popularity: 185.4
  },
  {
    id: 157336,
    title: 'Interstellar',
    overview: 'The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel.',
    poster_path: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    backdrop_path: '/xJHokMbljvjADYdit5fK5VQsXEG.jpg',
    vote_average: 8.4,
    release_date: '2014-11-07',
    genre_ids: [12, 18, 878],
    popularity: 210.2
  },
  {
    id: 155,
    title: 'The Dark Knight',
    overview: 'Batman raises the stakes in his war on crime with the help of Lt. Jim Gordon and District Attorney Harvey Dent against the Joker.',
    poster_path: '/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
    backdrop_path: '/nMKdUUepR0i5zn0y1T4CsSB5chy.jpg',
    vote_average: 8.5,
    release_date: '2008-07-18',
    genre_ids: [18, 28, 80, 53],
    popularity: 192.1
  },
  {
    id: 496243,
    title: 'Parasite',
    overview: 'All unemployed, Ki-taek and his family take peculiar interest in the wealthy and glamorous Parks, until they get entangled in an unexpected incident.',
    poster_path: '/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg',
    backdrop_path: '/TU9NIjwzjoKPwQHoHshkFcQUCG.jpg',
    vote_average: 8.5,
    release_date: '2019-05-30',
    genre_ids: [35, 53, 18],
    popularity: 164.8
  },
  {
    id: 693134,
    title: 'Dune: Part Two',
    overview: 'Follow the mythic journey of Paul Atreides as he unites with Chani and the Fremen while on a warpath of revenge against the conspirators.',
    poster_path: '/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
    backdrop_path: '/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg',
    vote_average: 8.2,
    release_date: '2024-02-27',
    genre_ids: [878, 12],
    popularity: 240.5
  },
  {
    id: 545611,
    title: 'Everything Everywhere All at Once',
    overview: 'An aging Chinese immigrant is swept up in an insane adventure, where she alone can save the world by exploring other universes.',
    poster_path: '/w3LxiVYdWWRvEVdn5RYq6jIqkb1.jpg',
    backdrop_path: '/fOy2Jurz9k6RnJnMUMRDAgBwru2.jpg',
    vote_average: 7.8,
    release_date: '2022-03-24',
    genre_ids: [28, 12, 878],
    popularity: 142.3
  }
]

const STATIC_TRENDING_SERIES = [
  {
    id: 66732,
    name: 'Stranger Things',
    overview: 'When a young boy vanishes, a small town uncovers a mystery involving secret experiments, terrifying supernatural forces, and one strange little girl.',
    poster_path: '/49WJfeN0moxb9IPfGn8AIqMGskD.jpg',
    backdrop_path: '/rcA17r3hfHtRtQmF04NCJzRFHGl.jpg',
    vote_average: 8.6,
    first_air_date: '2016-07-15',
    genre_ids: [10765, 9648, 18],
    popularity: 423.5
  },
  {
    id: 1396,
    name: 'Breaking Bad',
    overview: 'A high school chemistry teacher diagnosed with inoperable lung cancer turns to manufacturing and selling methamphetamine in order to secure his family\'s future.',
    poster_path: '/ggFHVNu6YYI5L9pCfOacjizRGt.jpg',
    backdrop_path: '/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg',
    vote_average: 8.9,
    first_air_date: '2008-01-20',
    genre_ids: [18, 80],
    popularity: 389.2
  },
  {
    id: 1399,
    name: 'Game of Thrones',
    overview: 'Seven noble families fight for control of the mythical land of Westeros. Friction between the houses leads to full-scale war.',
    poster_path: '/u3bZgnGQ9T01sWNhyveQz0wH0Hl.jpg',
    backdrop_path: '/suopoADq0k8YZr4dQXcU6pToj6s.jpg',
    vote_average: 8.4,
    first_air_date: '2011-04-17',
    genre_ids: [10765, 18, 10759],
    popularity: 512.8
  },
  {
    id: 60574,
    name: 'Peaky Blinders',
    overview: 'A gangster family epic set in 1900s England, centering on a gang who sew razor blades in the peaks of their caps, and their fierce boss Tommy Shelby.',
    poster_path: '/vUUqzWa2LnHIVqkaKVn3nyfVnBs.jpg',
    backdrop_path: '/wiE9doxiLwq3WyvggKCC8oiKB6V.jpg',
    vote_average: 8.5,
    first_air_date: '2013-09-12',
    genre_ids: [80, 18],
    popularity: 298.7
  },
  {
    id: 76479,
    name: 'The Boys',
    overview: 'A group of vigilantes set out to take down corrupt superheroes who abuse their superpowers.',
    poster_path: '/stTEycfG9928HYGEISBFaG1ngjM.jpg',
    backdrop_path: '/mY7SeH4HFFxW1hiI6cWuwCRKptN.jpg',
    vote_average: 8.5,
    first_air_date: '2019-07-26',
    genre_ids: [10759, 10765],
    popularity: 445.6
  },
  {
    id: 87108,
    name: 'Chernobyl',
    overview: 'In April 1986, an explosion at the Chernobyl nuclear power plant in the USSR becomes one of the world\'s worst man-made catastrophes.',
    poster_path: '/hlLXt2tOPT6RRnjiUmoxyG1LTFi.jpg',
    backdrop_path: '/900tHlUYUkp7Ol04XFSoAaEIXcT.jpg',
    vote_average: 8.7,
    first_air_date: '2019-05-06',
    genre_ids: [18],
    popularity: 189.4
  }
]

module.exports = {
  STATIC_TRENDING_MOVIES,
  STATIC_TRENDING_SERIES
}
