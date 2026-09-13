import { useCallback, useEffect, useState } from 'react'
import type { ChatAiConfiguration } from '../../../common/types'
import {
  fetchCurrentChatAiConfiguration,
  restoreDefaultChatAiConfiguration,
  saveChatAiConfiguration,
} from '../api/chat-ai-configuration.api'

export function useChatAiConfiguration(initialConfiguration: ChatAiConfiguration) {
  const [configuration, setConfiguration] = useState(initialConfiguration)
  const [isLoadingConfiguration, setIsLoadingConfiguration] = useState(true)
  const [isSavingConfiguration, setIsSavingConfiguration] = useState(false)
  const [configurationLoadError, setConfigurationLoadError] = useState<unknown>(null)

  useEffect(() => {
    let isCancelled = false

    fetchCurrentChatAiConfiguration()
      .then((currentConfiguration) => {
        if (!isCancelled) setConfiguration(currentConfiguration)
      })
      .catch((error: unknown) => {
        if (!isCancelled) setConfigurationLoadError(error)
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingConfiguration(false)
      })

    return () => {
      isCancelled = true
    }
  }, [])

  const updateConfigurationField = useCallback(
    <K extends keyof ChatAiConfiguration>(field: K, value: ChatAiConfiguration[K]) => {
      setConfiguration((currentConfiguration) => ({
        ...currentConfiguration,
        [field]: value,
      }))
    },
    [],
  )

  const persistCurrentConfiguration = useCallback(async () => {
    setIsSavingConfiguration(true)
    try {
      const savedConfiguration = await saveChatAiConfiguration(configuration)
      setConfiguration(savedConfiguration)
      return savedConfiguration
    } finally {
      setIsSavingConfiguration(false)
    }
  }, [configuration])

  const restoreConfigurationDefaults = useCallback(async () => {
    setIsSavingConfiguration(true)
    try {
      const defaultConfiguration = await restoreDefaultChatAiConfiguration()
      setConfiguration(defaultConfiguration)
      return defaultConfiguration
    } finally {
      setIsSavingConfiguration(false)
    }
  }, [])

  return {
    configuration,
    setConfiguration,
    updateConfigurationField,
    persistCurrentConfiguration,
    restoreConfigurationDefaults,
    isLoadingConfiguration,
    isSavingConfiguration,
    configurationLoadError,
  }
}
