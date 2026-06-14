import Stripe from 'stripe';
import { env } from '../config/env';

export const stripe = env.STRIPE_SECRET_KEY
  ? new Stripe(env.STRIPE_SECRET_KEY, { apiVersion: '2024-06-20' })
  : null;

export async function createTopUpIntent(userId: number, amount: number) {
  if (!stripe) {
    return {
      id: `pi_demo_${Date.now()}`,
      clientSecret: `pi_demo_secret_${userId}_${amount}`,
      amount
    };
  }

  const intent = await stripe.paymentIntents.create({
    amount,
    currency: 'usd',
    metadata: { userId: String(userId), purpose: 'balance_top_up' },
    automatic_payment_methods: { enabled: true }
  });

  return {
    id: intent.id,
    clientSecret: intent.client_secret,
    amount: intent.amount
  };
}

export async function createReaderConnectAccount(email: string) {
  if (!stripe) {
    return {
      accountId: `acct_demo_${Date.now()}`,
      onboardingUrl: 'https://connect.stripe.com/setup/demo'
    };
  }

  const account = await stripe.accounts.create({
    type: 'express',
    email,
    capabilities: {
      transfers: { requested: true }
    },
    business_type: 'individual'
  });
  const link = await stripe.accountLinks.create({
    account: account.id,
    refresh_url: `${env.FRONTEND_ORIGIN}/dashboard`,
    return_url: `${env.FRONTEND_ORIGIN}/dashboard`,
    type: 'account_onboarding'
  });

  return {
    accountId: account.id,
    onboardingUrl: link.url
  };
}

export async function transferReaderPayout(stripeAccountId: string, amount: number) {
  if (!stripe) {
    return { transferId: `tr_demo_${Date.now()}` };
  }
  const transfer = await stripe.transfers.create({
    amount,
    currency: 'usd',
    destination: stripeAccountId,
    metadata: { purpose: 'reader_manual_payout' }
  });
  return { transferId: transfer.id };
}
