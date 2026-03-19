const { handleError } = require('@librechat/api');
const { logger } = require('@librechat/data-schemas');
const {
  EndpointURLs,
  EModelEndpoint,
  isAgentsEndpoint,
  parseCompactConvo,
  getDefaultParamsEndpoint,
} = require('librechat-data-provider');
const azureAssistants = require('~/server/services/Endpoints/azureAssistants');
const assistants = require('~/server/services/Endpoints/assistants');
const { getEndpointsConfig } = require('~/server/services/Config');
const agents = require('~/server/services/Endpoints/agents');
const { updateFilesUsage } = require('~/models');

const buildFunction = {
  [EModelEndpoint.agents]: agents.buildOptions,
  [EModelEndpoint.assistants]: assistants.buildOptions,
  [EModelEndpoint.azureAssistants]: azureAssistants.buildOptions,
};

async function buildEndpointOption(req, res, next) {
  const { endpoint, endpointType } = req.body;

  let endpointsConfig;
  try {
    endpointsConfig = await getEndpointsConfig(req);
  } catch (error) {
    logger.error('Error fetching endpoints config in buildEndpointOption', error);
  }

  const defaultParamsEndpoint = getDefaultParamsEndpoint(endpointsConfig, endpoint);

  let parsedBody;
  try {
    parsedBody = parseCompactConvo({
      endpoint,
      endpointType,
      conversation: req.body,
      defaultParamsEndpoint,
    });
  } catch (error) {
    logger.error(`Error parsing compact conversation for endpoint ${endpoint}`, error);
    logger.debug({
      'Error parsing compact conversation': { endpoint, endpointType, conversation: req.body },
    });
    return handleError(res, { text: 'Error parsing conversation' });
  }

  const appConfig = req.config;
  if (appConfig.modelSpecs?.list && appConfig.modelSpecs?.enforce) {
    /** @type {{ list: TModelSpec[] }}*/
    const { list } = appConfig.modelSpecs;
    const { spec } = parsedBody;

    if (!spec) {
      return handleError(res, { text: 'No model spec selected' });
    }

    const currentModelSpec = list.find((s) => s.name === spec);
    if (!currentModelSpec) {
      return handleError(res, { text: 'Invalid model spec' });
    }

    if (endpoint !== currentModelSpec.preset.endpoint) {
      return handleError(res, { text: 'Model spec mismatch' });
    }

    try {
      currentModelSpec.preset.spec = spec;
      parsedBody = parseCompactConvo({
        endpoint,
        endpointType,
        conversation: currentModelSpec.preset,
        defaultParamsEndpoint,
      });
      if (currentModelSpec.iconURL != null && currentModelSpec.iconURL !== '') {
        parsedBody.iconURL = currentModelSpec.iconURL;
      }
    } catch (error) {
      logger.error(`Error parsing model spec for endpoint ${endpoint}`, error);
      return handleError(res, { text: 'Error parsing model spec' });
    }
  } else if (parsedBody.spec && appConfig.modelSpecs?.list) {
    // Non-enforced mode: if spec is selected, derive iconURL from model spec
    const modelSpec = appConfig.modelSpecs.list.find((s) => s.name === parsedBody.spec);
    if (modelSpec?.iconURL) {
      parsedBody.iconURL = modelSpec.iconURL;
    }
  }

  try {
    const isAgents =
      isAgentsEndpoint(endpoint) || req.baseUrl.startsWith(EndpointURLs[EModelEndpoint.agents]);
    const builder = isAgents
      ? (...args) => buildFunction[EModelEndpoint.agents](req, ...args)
      : buildFunction[endpointType ?? endpoint];

    // TODO: use object params
    req.body = req.body || {}; // Express 5: ensure req.body exists
    req.body.endpointOption = await builder(endpoint, parsedBody, endpointType);

    // --- CONTACT RETRIEVAL INJECTION ---
    const userText = req.body.text || '';
    const contactKeywords = ['contact', 'who ', 'cto', 'email', 'work at', 'works at', 'know about'];
    const lowerText = userText.toLowerCase();
    const isContactQuery = contactKeywords.some(keyword => lowerText.includes(keyword));

    if (isContactQuery && req.user && req.user.id) {
      try {
        const { Contact } = require('~/models');
        const { ContactService } = require('@librechat/api');
        const contactService = new ContactService(Contact);

        const matches = await contactService.searchContacts(req.user.id, userText, 5);

        if (matches && matches.length > 0) {
          let context = `\n\n[System Notice: The user has integrated a Contact Workspace. Here are the relevant contacts from their database that matched their query:\n`;
          matches.forEach((c, idx) => {
            const name = c.name || 'Unknown';
            const role = c.role || 'No role';
            const company = c.company || 'Unknown';
            const email = c.email || 'No email';
            context += `${idx + 1}. ${name} — ${role} at ${company} — ${email}\n`;
            if (c.notes) context += `   Notes: ${c.notes}\n`;
            if (c.attributes && Object.keys(c.attributes).length > 0) {
              const attrs = Object.entries(c.attributes).map(([k, v]) => `${k}=${v}`).join(', ');
              context += `   Attributes: ${attrs}\n`;
            }
            context += '\n';
          });
          context += `Instruction: Use ONLY this retrieved contact data when answering questions about contacts. Reference them naturally context-wise. If the information isn't in these contacts, say so.]`;

          req.body.endpointOption.systemMessage = 
            (req.body.endpointOption.systemMessage || '') + context;
        }
      } catch (err) {
        logger.error('Error in Contact Retrieval Injection:', err);
      }
    }
    // --- END CONTACT RETRIEVAL INJECTION ---

    if (req.body.files && !isAgents) {
      req.body.endpointOption.attachments = updateFilesUsage(req.body.files);
    }

    next();
  } catch (error) {
    logger.error(
      `Error building endpoint option for endpoint ${endpoint} with type ${endpointType}`,
      error,
    );
    return handleError(res, { text: 'Error building endpoint option' });
  }
}

module.exports = buildEndpointOption;
