import { useEffect, useMemo, useState } from 'react'

const DEFAULT_CITY = 'London'

const weatherCodeMap = {
  0: { label: 'Clear sky', icon: '☀️' },
  1: { label: 'Mainly clear', icon: '🌤️' },
  2: { label: 'Partly cloudy', icon: '⛅' },
  3: { label: 'Overcast', icon: '☁️' },
  45: { label: 'Fog', icon: '🌫️' },
  48: { label: 'Rime fog', icon: '🌫️' },
  51: { label: 'Light drizzle', icon: '🌦️' },
  53: { label: 'Drizzle', icon: '🌦️' },
  55: { label: 'Dense drizzle', icon: '🌧️' },
  56: { label: 'Freezing drizzle', icon: '🌨️' },
  57: { label: 'Freezing drizzle', icon: '🌨️' },
  61: { label: 'Light rain', icon: '🌦️' },
  63: { label: 'Rain', icon: '🌧️' },
  65: { label: 'Heavy rain', icon: '🌧️' },
  66: { label: 'Freezing rain', icon: '🌨️' },
  67: { label: 'Freezing rain', icon: '🌨️' },
  71: { label: 'Light snow', icon: '🌨️' },
  73: { label: 'Snow', icon: '❄️' },
  75: { label: 'Heavy snow', icon: '❄️' },
  77: { label: 'Snow grains', icon: '❄️' },
  80: { label: 'Light showers', icon: '🌦️' },
  81: { label: 'Showers', icon: '🌧️' },
  82: { label: 'Heavy showers', icon: '🌧️' },
  85: { label: 'Snow showers', icon: '🌨️' },
  86: { label: 'Heavy snow showers', icon: '🌨️' },
  95: { label: 'Thunderstorm', icon: '⛈️' },
  96: { label: 'Thunderstorm with hail', icon: '⛈️' },
  99: { label: 'Thunderstorm with hail', icon: '⛈️' }
}

function formatTemperature(value) {
  return `${Math.round(value)}°C`
}

function getWeatherDetails(code) {
  const details = weatherCodeMap[code]

  return details || { label: 'Current conditions', icon: '🌤️' }
}

function App() {
  const [city, setCity] = useState(DEFAULT_CITY)
  const [query, setQuery] = useState(DEFAULT_CITY)
  const [weather, setWeather] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function fetchWeather() {
      setLoading(true)
      setError('')

      try {
        const geoResponse = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
        )

        if (!geoResponse.ok) {
          throw new Error('Unable to locate that city right now.')
        }

        const geoData = await geoResponse.json()

        if (!geoData.results?.length) {
          throw new Error('City not found. Please try another location.')
        }

        const { latitude, longitude, name, country } = geoData.results[0]

        const weatherResponse = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,pressure_msl,visibility,weather_code&timezone=auto`
        )

        if (!weatherResponse.ok) {
          throw new Error('Unable to fetch weather data for that city.')
        }

        const weatherData = await weatherResponse.json()

        if (!active) {
          return
        }

        setWeather({
          name,
          country,
          current: weatherData.current,
          units: weatherData.current_units
        })
      } catch (err) {
        if (!active) {
          return
        }

        setWeather(null)
        setError(err.message || 'Unable to fetch weather data.')
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    fetchWeather()

    return () => {
      active = false
    }
  }, [city])

  const summary = useMemo(() => {
    if (!weather) {
      return null
    }

    const details = getWeatherDetails(weather.current.weather_code)

    return {
      icon: details.icon,
      condition: details.label,
      description: details.label
    }
  }, [weather])

  const handleSubmit = (event) => {
    event.preventDefault()
    const trimmed = query.trim()

    if (!trimmed) {
      setError('Enter a city name to search.')
      return
    }

    setCity(trimmed)
  }

  return (
    <div className="app-shell">
      <div className="glass-card">
        <p className="eyebrow">Weather App</p>
        <h1>Search any city and see live weather details</h1>
        <p className="subtitle">
          Get current temperature, humidity, wind speed, and a dynamic icon in a mobile-friendly layout.
        </p>

        <form onSubmit={handleSubmit} className="search-form">
          <label htmlFor="city" className="sr-only">City name</label>
          <input
            id="city"
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Enter city name"
          />
          <button type="submit">Search</button>
        </form>

        {loading && <p className="status">Loading weather...</p>}
        {error && <p className="error">{error}</p>}

        {weather && (
          <section className="weather-panel">
            <div>
              <p className="location">{weather.name}, {weather.country}</p>
              <p className="temp">{formatTemperature(weather.current.temperature_2m)}</p>
              <p className="feels-like">Feels like {formatTemperature(weather.current.apparent_temperature)}</p>
            </div>

            <div className="condition-block">
              <span className="weather-icon" aria-hidden="true">{summary?.icon}</span>
              <div>
                <p className="condition">{summary?.condition}</p>
                <p className="description">{summary?.description}</p>
              </div>
            </div>

            <div className="detail-grid">
              <article>
                <p className="detail-label">Humidity</p>
                <p className="detail-value">{weather.current.relative_humidity_2m}%</p>
              </article>
              <article>
                <p className="detail-label">Wind</p>
                <p className="detail-value">{Math.round(weather.current.wind_speed_10m)} km/h</p>
              </article>
              <article>
                <p className="detail-label">Pressure</p>
                <p className="detail-value">{Math.round(weather.current.pressure_msl)} hPa</p>
              </article>
              <article>
                <p className="detail-label">Visibility</p>
                <p className="detail-value">
                  {typeof weather.current.visibility === 'number'
                    ? `${Math.round(weather.current.visibility / 1000)} km`
                    : 'N/A'}
                </p>
              </article>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

export default App
