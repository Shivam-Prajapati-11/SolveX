/**
 * Network connectivity and backend availability check utilities
 */

export const checkNetworkConnectivity = async () => {
  try {
    const response = await fetch('https://www.google.com', { mode: 'no-cors' })
    return true
  } catch (error) {
    return false
  }
}

export const checkBackendAvailability = async (backendUrl) => {
  try {
    const url = backendUrl || (import.meta.env.VITE_API_URL || 'http://localhost:5000/api')
    const response = await fetch(url + '/health', {
      method: 'GET',
      timeout: 5000,
    })
    return response.ok
  } catch (error) {
    return false
  }
}

export const getNetworkErrorDetails = async () => {
  const isOnline = navigator.onLine
  const hasConnection = await checkNetworkConnectivity()
  const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
  const isBackendAvailable = await checkBackendAvailability(backendUrl)

  return {
    isOnline,
    hasInternetConnection: hasConnection,
    backendUrl,
    isBackendAvailable,
    diagnosis: getDiagnosis(isOnline, hasConnection, isBackendAvailable),
  }
}

const getDiagnosis = (isOnline, hasConnection, isBackendAvailable) => {
  if (!isOnline) {
    return 'Your device is offline. Please check your internet connection.'
  }
  
  if (!hasConnection) {
    return 'Internet connection issue detected. Please check your network.'
  }
  
  if (!isBackendAvailable) {
    return 'Backend server is not responding. Make sure it\'s running at ' + (import.meta.env.VITE_API_URL || 'http://localhost:5000/api')
  }
  
  return 'Network error detected. Please try again.'
}

// Listen for online/offline events
export const setupNetworkListener = (callback) => {
  window.addEventListener('online', () => callback(true))
  window.addEventListener('offline', () => callback(false))
}
