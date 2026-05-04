import googleServicesJson from '../../android/app/google-services.json';

const ANDROID_APPLICATION_ID = 'com.indobluesea_demo';

type GoogleServicesFile = {
  project_info: {
    project_number: string;
    project_id: string;
    storage_bucket: string;
  };
  client: Array<{
    client_info: {
      mobilesdk_app_id: string;
      android_client_info?: { package_name: string };
    };
    api_key: Array<{ current_key: string }>;
  }>;
};

const googleServices = googleServicesJson as GoogleServicesFile;

function pickAndroidClient(gs: GoogleServicesFile) {
  const clients = gs.client ?? [];
  return (
    clients.find(
      c =>
        c.client_info?.android_client_info?.package_name ===
        ANDROID_APPLICATION_ID,
    ) ?? clients[0]
  );
}

export function isFirebaseConfigured(): boolean {
  const client = pickAndroidClient(googleServices);
  const pi = googleServices.project_info;
  const apiKey = client?.api_key?.[0]?.current_key ?? '';
  const appId = client?.client_info?.mobilesdk_app_id ?? '';
  const projectId = pi?.project_id ?? '';
  return apiKey.length > 0 && projectId.length > 0 && appId.length > 0;
}
