// Plugs the phone's storage, hashing and (optionally) the AWS backend into the shared data layer.
// Imported once by the root layout, before any data call.
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Crypto from 'expo-crypto'
import Constants from 'expo-constants'
import { Amplify } from 'aws-amplify'
import * as amplifyAuth from 'aws-amplify/auth'
import 'aws-amplify/auth/enable-oauth-listener'
import { Hub } from 'aws-amplify/utils'
import { generateClient } from 'aws-amplify/data'
import type { Schema } from '../../../amplify/data/resource'
import { configureRuntime, socialProvidersFromOutputs, type AuthEvent } from '@shared/data/runtime'
import { hydrateLocalDb } from '@shared/data/localStore'

const outputs = (Constants.expoConfig?.extra?.amplifyOutputs ?? null) as Record<string, unknown> | null

export const isCloudBackend = !!outputs && Object.keys(outputs).length > 0

if (isCloudBackend) {
  Amplify.configure(outputs as Parameters<typeof Amplify.configure>[0])
}

configureRuntime({
  isCloud: isCloudBackend,
  createDataClient: isCloudBackend ? authMode => generateClient<Schema>({ authMode }) : undefined,
  cloudAuth: isCloudBackend ? amplifyAuth : undefined,
  storage: AsyncStorage,
  sha256: text => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text),
  socialProviders: isCloudBackend ? socialProvidersFromOutputs(outputs) : [],
  listenForAuthEvents: isCloudBackend
    ? listener => Hub.listen('auth', ({ payload }) => listener(payload.event as AuthEvent, payload))
    : undefined
})

/** Loads on-device demo data (no-op in cloud mode). Await before rendering the app. */
export async function prepareData(): Promise<void> {
  if (!isCloudBackend) await hydrateLocalDb()
}
