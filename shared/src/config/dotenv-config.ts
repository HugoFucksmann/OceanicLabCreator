import path from 'path';
import fs from 'fs';

export type ServiceType = 'api' | 'worker';

export function configureEnvironment(serviceType: ServiceType) {
  console.log(`[shared-dotenv] Configuring environment for service: ${serviceType}`);

  const credentialVarName = serviceType === 'api' 
    ? 'OCEANIC_API_CREDENTIALS' 
    : 'OCEANIC_WORKER_CREDENTIALS';
    
  const credentialPath = process.env[credentialVarName];

  if (credentialPath) {
    // Resolve the path relative to the project root
    const projectRoot = path.resolve(process.cwd(), '..');
    const absoluteCredentialsPath = path.isAbsolute(credentialPath) 
      ? credentialPath 
      : path.resolve(projectRoot, credentialPath);

    if (fs.existsSync(absoluteCredentialsPath)) {
      process.env.INTERNAL_GCS_CREDENTIALS = absoluteCredentialsPath;
      console.log(`[shared-dotenv] Resolved ${credentialVarName} to absolute path: ${absoluteCredentialsPath}`);
    } else {
      console.error(`[shared-dotenv] CRITICAL: Credential file not found at ${absoluteCredentialsPath}`);
    }
  } else {
    console.warn(`[shared-dotenv] WARNING: ${credentialVarName} is not defined in the environment.`);
  }
}