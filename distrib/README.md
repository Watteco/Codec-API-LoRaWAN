# English
[→ Français](#français)

## Online LoRaWAN codec decoder

A web tool allowing you to:
- decode uplinks using the codecs from `distrib/`
- encode downlinks
- run examples from `examples.json`.

➡ Open the tool here: https://watteco.github.io/Codec-API-LoRaWAN/

## Table of Contents
- [Usage](#usage)
- [Customizing Output](#customizing-output)
  - [Custom Batch Parameters](#custom-batch-parameters)
  - [Custom Units](#custom-units)
  - [Endpoint Correspondences](#endpoint-correspondences)
- [Installing Codecs via NPM](#installing-codecs-via-npm)
- [Using the Watteco codec API](#using-the-watteco-codec-api)
  - [With NodeRED >1.3.0, connected to the internet](#with-nodered-130-connected-to-the-internet)
  - [With NodeRED <1.3.0, or any version not connected to the internet](#with-nodered-130-or-any-version-not-connected-to-the-internet)
  - [With Chirpstack](#using-the-watteco-codec-api-with-chirpstack)

The drivers are provided as `main.js` files, with one file per sensor type. Each driver, regardless of the sensor, offers a simple API that complies with the  
[TSO13-1.0.0 Payload Codec API](https://resources.lora-alliance.org/technical-specifications/ts013-1-0-0-payload-codec-api) specifications.

You can consult the [list of drivers](DRIVERS.md) provided by Watteco, which also includes the "variables" that each driver can return.

## Usage

Calling driver API:

```javascript
    output = driver.decodeUplink(input)
```

The `input` object is built like this:  

```javascript
    input:{
        //"bytes": [17, 10, 4, 2, 0, 0, 41, 11, 137], // The frame should be a 'bytes array'  
        "bytes": "110A04020000290B89"                 // however it can be given as 'hex string'
        "fPort": 125,                                 // The port (Watteco always use 125)
        "recvTime": "2023-07-19T07:51:31.598957793Z"  // The date in ISO 8601 format
    }
```

`bytes` contains the frame's application payload as a byte array or a hexadecimal string. In a string, you can separate complete bytes with whitespace or a colon, as in `310A 00:0C`. The codec rejects incomplete bytes and other characters.

`fPort` is the decimal value of the sender port.  

`recvTime` is the optional uplink reception timestamp. Pass the platform's reception time as an ISO 8601 string when available. If `recvTime` is missing or cannot be parsed, the codec uses the time it runs, which approximates the reception time when the platform decodes each uplink as it arrives.

For tests and replays, pass a fixed `recvTime` such as `"2023-07-19T07:51:31.598Z"` to get consistent timestamps across runs.

The `output` without errors is like this:  

```javascript
    output:{
        data:{ 
            samples: [ // This array could contain multiple samples of multiple variables (here only one variable, one sample)
                {
                    "variable": "temperature",
                    "value": 29.53,
                    "date": "2023-07-19T07:51:31.598957793Z",
                    "unit": "Cel"
                }
            ]
            // To ease output usage in some infrastructures, LAST sample of each variable is duplicated directly 
            // under data as a "<variable>" : "<value"> object
            "temperature": 29.53,
            "temperature_unit": "Cel"
        },
        warning:[]
    }
```

`data.samples` is a formatted objects list ; each object contains the fields `variable`,`value`,`date`.  

- `variable` contains a string of the name. [(see possible *variables* from our drivers list)](DRIVERS.md).
- `value` contains the data value in its corresponding format (uint, int, float, ...).   
- `date` is a string in the ISO 8601 date format. It is the input date for standard report or at last input date for batch report.  

`warning` contains the alarms you configured on the reports.  

Last sample of each variable is also extracted in a different format directly under data. ( here: "temperature": 29.53)

The `output` with errors is like this:  

```javascript
    output:{
        error:""
        warning:[]
    }
```

As the try/catch method is used, error contains the first error encountered and cut the processing.  

## Customizing Output

You can customize the codec output by providing optional parameters to the `decodeUplink` function:

```javascript
output = driver.decodeUplink(input, optBatchParams, optEndpointCorresponder, optUnits)
```

### Custom Batch Parameters

You can customize the batch parameter configuration to change how variables are interpreted and named:

```javascript
// IMPORTANT: First, paste the entire main.js file content here, at the beginning of your script
// ... (large compressed driver code from main.js) ...

function Decode(fPort, bytes) {
  var _input = {
      "bytes": bytes,
      "fPort": fPort,
      "recvTime": new Date().toISOString()
  };
  
  // IMPORTANT: Define the optBatchParams variable locally inside the Decode function
  var optBatchParams = [
    4, // Number of parameters
    [
      { taglbl: 0, resol: 1, sampletype: 10, lblname: "In1" }, // Custom label name
      { taglbl: 1, resol: 1, sampletype: 10, lblname: "In2" },
      { taglbl: 2, resol: 1, sampletype: 10, lblname: "In3" },
      { taglbl: 3, resol: 1, sampletype: 10, lblname: "In4" },
      { taglbl: 4, resol: 1, sampletype: 10, lblname: "In5" },
      { taglbl: 5, resol: 1, sampletype: 10, lblname: "In6" }
    ]
  ];

  return driver.decodeUplink(_input, optBatchParams);
}
```

### Custom Units

You can override the default units for variables:

```javascript
// IMPORTANT: First, paste the entire main.js file content here, at the beginning of your script
// ... (large compressed driver code from main.js) ...

function Decode(fPort, bytes) {
  var _input = {
      "bytes": bytes,
      "fPort": fPort,
      "recvTime": new Date().toISOString()
  };
  
  // IMPORTANT: Define the optUnits variable locally inside the Decode function
  var optUnits = {
    "disposable_battery_voltage": "Volts",
    "temperature": "Celsius",
    "humidity": "Humidity percentage",
    "battery_voltage": "Volts"
  };
  
  return driver.decodeUplink(_input, null, null, optUnits);
}
```

### Endpoint Correspondences

You can map endpoints to specific variable names:

```javascript
// IMPORTANT: First, paste the entire main.js file content here, at the beginning of your script
// ... (large compressed driver code from main.js) ...

function Decode(fPort, bytes) {
  var _input = {
      "bytes": bytes,
      "fPort": fPort,
      "recvTime": new Date().toISOString()
  };
  
  // IMPORTANT: Define the optEndpointCorresponder variable locally inside the Decode function
  var optEndpointCorresponder = {
    pin_state: ["violation_detection"]
  };
  
  return driver.decodeUplink(_input, null, optEndpointCorresponder);
}
```

## Installing Codecs via NPM

If you wish to get the device via npm, you need to do this:

```bash
    npm install <npm-package>
```

Our current modules can be listed : 
- From current Watteco repository [drivers from'distrib' directory](DRIVERS.md)
- From [the list of published drivers on the npm website](https://www.npmjs.com/~watteco)


## Using the Watteco codec API
### Using the Watteco codec API with NodeRED
#### With NodeRED >`1.3.0`, connected to the internet
[→ Français](#utilisation-de-lapi-codec-watteco-avec-nodered-130)

The first step is to set-up a Javascript node to import the module you need via npm.  
You'll find the modules list [above](#npm).  
To set that up, add the module in the "Setup" tab of the Javascript node.  

![Setup tab](/sources_readme/wattecoConfNodeRedEn.png)

You will then be able to call it from the node like this:
`moduleName.driver.decodeUplink(input)`  
with the input being in the format:

```javascript
{
    "bytes": [17, 10, 4, 2, 0, 0, 41, 11, 137],  // The frame in a bytes list
    "fPort": 125,                                // The port (Watteco always use 125)
    "recvTime": "2023-07-19T07:51:31.598957793Z" // The date in ISO 8601 format
}
```

Here is an example, assuming the input is coming in base64:

```javascript
// You must import the sensor decoder from npm via the configuration tab
// Don't forget to set "functionExternalModules: true," in your "settings.js" file

if (msg.payload.data && typeof msg.payload.data === 'string') {

    const buffer = Buffer.from(msg.payload.data, 'base64'); // The frame arrives in base64 in msg.payload.data

    var date = new Date(msg.payload.time); // The date is recuperated from msg.payload.time
                                          // under any format and is transformed to ISO 8601
    var inputObject = {
        "bytes": buffer, // The frame in a bytes list
        "fPort": 125,    // The port (Watteco always use 125)
        "recvTime": date // The date in ISO 8601 format
    }

} else {
    node.error("The message doesn't carry a Base64 frame");
    return null;
}

msg.payload = wattecoVaqaOPlus.driver.decodeUplink(inputObject);
return msg;
```

You can download this [NodeRED example (exported in JSON)](/sources_readme/VaqaoDecodingExampleNpmEn.json). It decodes a base64 Vaqa'o batch frame. Once downloaded, you can directly import it to NodeRED via the `Import` button in the right menu.


### Using the Watteco codec API with NodeRED 
#### With NodeRED <`1.3.0`, or any version not connected to the internet
[→ Français](#avec-nodered-130-ou-toute-version-non-connectée-à-internet)

On these former nodered version of NodeRED, `npm` is not available. Then, the first step is to import manually the codec into a Javascript node.  
You'll find all the codecs, by sensor, [here](https://github.com/Watteco/Codec-API-LoRaWAN/tree/main/distrib).  
Choose your sensor, then copy the content of the corresponding `main.js` file and simply paste it at the beginning of your javascript node.  

You will then be able to call it from the node like this:
`driver.decodeUplink(input)`  
with the input being in the format:

```javascript
{
    "bytes": [17, 10, 4, 2, 0, 0, 41, 11, 137],  // The frame in a bytes list
    "fPort": 125,                                // The port (Watteco always use 125)
    "recvTime": "2023-07-19T07:51:31.598957793Z" // The date in ISO 8601 format
}
```

Download this [NodeRED example (exported in JSON)](/sources_readme/VaqaoDecodingExampleNoNpmEn.json). It decodes a base64 Vaqa'o batch frame. Once downloaded, you can directly import it to NodeRED via the `Import` button in the right menu.

## Using the Watteco codec API with Chirpstack
[→ Français](#utilisation-de-lapi-codec-watteco-avec-chirpstack)

### ChirpStack v4 and later

ChirpStack v4 supports the TS013 payload codec API used by the Watteco codecs. Select the JavaScript codec in the device profile and paste the complete content of the `main.js` file matching your sensor. No additional `Decode(fPort, bytes)` wrapper is required.

### ChirpStack before v4

The instructions below apply only to ChirpStack versions earlier than v4.

The first step is to import manually the codec into your Chirpstack interface. 
You'll find all the codecs, by sensor, [here](https://github.com/Watteco/Codec-API-LoRaWAN/tree/main/distrib).  
Choose your sensor, then copy the content of the corresponding `main.js` file then simply paste into the "Codec" section of the Chirpstack interface.  
 
*With our former codecs, you may also have to replace ",exports.driver=driver;" by ";" at the end of the compressed codec line.*
*In recent codec ( >= v1.1.0) the exports is conditionally done according to you JS env capability. Change is not necessary.*

```javascript
// IMPORTANT: First, paste the entire main.js file content here, at the beginning of your script
// ... (large compressed driver code from main.js) ...

function Decode (fPort, bytes)
{
  var _input = {
    "bytes": bytes,
    "fPort": fPort,
    "recvTime": new Date().toISOString() // time is in ISO 8601 format
  }
  return driver.decodeUplink(_input);
}
```
  
Your Chirpstack installation is now able to decode your sensor's frames.


# Français
[→ English](#english)

## Décodeur de codecs LoRaWAN en ligne

Un outil web permettant de :

- décoder les trames uplink en utilisant les codecs du répertoire `distrib/`
- encoder des downlinks
- tester les exemples fournis dans `examples.json`

➡ Accéder à l’outil : https://watteco.github.io/Codec-API-LoRaWAN/

## Table des matières
- [Utilisation](#utilisation)
- [Personnalisation de la sortie](#personnalisation-de-la-sortie)
  - [Paramètres Batch personnalisés](#paramètres-batch-personnalisés)
  - [Unités personnalisées](#unités-personnalisées)
  - [Correspondances des points terminaux](#correspondances-des-points-terminaux)
- [Installation des codecs via NPM](#installation-des-codecs-via-npm)
- [Utilisation de l'API codec Watteco](#utilisation-de-lapi-codec-watteco)
  - [Avec NodeRED >1.3.0, connecté à internet](#avec-nodered-130-connecté-à-internet)
  - [Avec NodeRED <1.3.0, ou toute version non connectée à internet](#avec-nodered-130-ou-toute-version-non-connectée-à-internet)
  - [Utilisation de l'API codec Watteco avec Chirpstack](#utilisation-de-lapi-codec-watteco-avec-chirpstack)

Les drivers sont fournis sous forme de fichiers `main.js`, un fichier par type de capteur.  
Chaque driver, quel que soit le capteur, offre une API simple conforme aux spécifications de la  
[TSO13-1.0.0 Payload Codec API](https://resources.lora-alliance.org/technical-specifications/ts013-1-0-0-payload-codec-api).

Vous pouvez consulter la [liste des drivers](DRIVERS.md)  
mise à disposition par Watteco, qui inclut également les "variables" pouvant être retournées par chaque driver.

## Utilisation

La fonction appelée est :  

```javascript
    output = driver.decodeUplink(input)
```

L'objet `input` est construit comme ceci:  

```javascript
    input:{
        //"bytes": [17, 10, 4, 2, 0, 0, 41, 11, 137], // La trame doit être un 'tableau d'octets'  
        "bytes": "110A04020000290B89"                 // mais elle peut être fournie sous forme de 'chaîne hexadécimale'
        "fPort": 125,                                 // Le port (Watteco utilise toujours 125)
        "recvTime": "2023-07-19T07:51:31.598957793Z"  // La date au format ISO 8601
    }
```

`bytes` contient la charge utile de la trame sous forme de tableau d’octets ou de chaîne hexadécimale. Dans une chaîne, on peut séparer les octets complets par des espaces, des tabulations, des retours à la ligne ou un deux-points, comme dans `310A 00:0C`. Le codec rejette les octets incomplets et les autres caractères.

`fPort` est la valeur décimale du port de l'émetteur.  

`recvTime` est l’horodatage facultatif de réception de l’uplink. Si la plateforme fournit cette date, transmettez-la sous forme de chaîne ISO 8601. Si `recvTime` est absent ou illisible, le codec utilise l’heure d’exécution, qui donne une approximation de l’heure de réception lorsque la plateforme décode chaque uplink dès son arrivée.

Pour les tests et les rejeux, fournissez un `recvTime` fixe comme `"2023-07-19T07:51:31.598Z"` pour obtenir les mêmes horodatages à chaque décodage.

La sortie `output` sans erreurs ressemble à ceci :  

```javascript
    output:{
        data:{ 
            samples: [ // Ce tableau peut contenir plusieurs échantillons de plusieurs variables (ici une seule variable, un seul échantillon)
                {
                    "variable": "temperature",
                    "value": 29.53,
                    "date": "2023-07-19T07:51:31.598957793Z",
                    "unit": "Cel"
                }
            ]
            // Pour faciliter l'utilisation de la sortie dans certaines infrastructures, le DERNIER échantillon de chaque variable est dupliqué 
            // directement sous data en tant qu'objet "<variable>" : "<valeur>"
            "temperature": 29.53,
            "temperature_unit": "Cel"
        },
        warning:[]
    }
```

`data.samples` est une liste d'objets formatés ; chaque objet contient les champs `variable`,`value`,`date`.  

- `variable` contient une chaîne avec le nom. [(voir les *variables* possibles dans notre liste de drivers)](DRIVERS.md).
- `value` contient la valeur des données dans son format correspondant (uint, int, float, ...).   
- `date` est une chaîne au format de date ISO 8601. Il s'agit de la date d'entrée pour un rapport standard ou de la dernière date d'entrée pour un rapport de type batch.  

`warning` contient les alarmes que vous avez configurées sur les rapports.  

Le dernier échantillon de chaque variable est également extrait dans un format différent directement sous data. (ici : `"temperature": 29.53`)

La sortie `output` en cas d'erreurs est comme ceci :  

```javascript
    output:{
        error:""
        warning:[]
    }
```

Comme la méthode try/catch est utilisée, `error` contient la première erreur rencontrée et interrompt le traitement.  

## Personnalisation de la sortie

Vous pouvez personnaliser la sortie du codec en fournissant des paramètres optionnels à la fonction `decodeUplink` :

```javascript
output = driver.decodeUplink(input, optBatchParams, optEndpointCorresponder, optUnits)
```

### Paramètres Batch personnalisés

Vous pouvez personnaliser la configuration des paramètres batch pour modifier l'interprétation et le nommage des variables :

```javascript
// IMPORTANT : D'abord, collez tout le contenu du fichier main.js ici, au début de votre script
// ... (code du driver compressé issu de main.js) ...

function Decode(fPort, bytes) {
  var _input = {
      "bytes": bytes,
      "fPort": fPort,
      "recvTime": new Date().toISOString()
  };
  
  // IMPORTANT : Définissez la variable optBatchParams localement à l'intérieur de la fonction Decode
  var optBatchParams = [
    4, // Nombre de paramètres
    [
      { taglbl: 0, resol: 1, sampletype: 10, lblname: "In1" }, // Nom d'étiquette personnalisé
      { taglbl: 1, resol: 1, sampletype: 10, lblname: "In2" },
      { taglbl: 2, resol: 1, sampletype: 10, lblname: "In3" },
      { taglbl: 3, resol: 1, sampletype: 10, lblname: "In4" },
      { taglbl: 4, resol: 1, sampletype: 10, lblname: "In5" },
      { taglbl: 5, resol: 1, sampletype: 10, lblname: "In6" }
    ]
  ];

  return driver.decodeUplink(_input, optBatchParams);
}
```

### Unités personnalisées

Vous pouvez remplacer les unités par défaut des variables :

```javascript
// IMPORTANT : D'abord, collez tout le contenu du fichier main.js ici, au début de votre script
// ... (code du driver compressé issu de main.js) ...

function Decode(fPort, bytes) {
  var _input = {
      "bytes": bytes,
      "fPort": fPort,
      "recvTime": new Date().toISOString()
  };
  
  // IMPORTANT : Définissez la variable optUnits localement à l'intérieur de la fonction Decode
  var optUnits = {
    "disposable_battery_voltage": "Volts",
    "temperature": "Celsius",
    "humidity": "Pourcents d'Humidité",
    "battery_voltage": "Volts"
  };
  
  return driver.decodeUplink(_input, null, null, optUnits);
}
```

### Correspondances des points terminaux

Vous pouvez mapper des points terminaux à des noms de variables spécifiques :

```javascript
// IMPORTANT : D'abord, collez tout le contenu du fichier main.js ici, au début de votre script
// ... (code du driver compressé issu de main.js) ...

function Decode(fPort, bytes) {
  var _input = {
      "bytes": bytes,
      "fPort": fPort,
      "recvTime": new Date().toISOString()
  };
  
  // IMPORTANT : Définissez la variable optEndpointCorresponder localement à l'intérieur de la fonction Decode
  var optEndpointCorresponder = {
    pin_state: ["violation_detection"]
  };
  
  return driver.decodeUplink(_input, null, optEndpointCorresponder);
}
```

## Installation des codecs via NPM

Si vous souhaitez obtenir le module via npm, vous devez exécuter :

```bash
    npm install <npm-package>
```

Nos modules actuels sont listés : 
- Depuis le dépôt Watteco [drivers du répertoire 'distrib'](DRIVERS.md)
- Depuis [la liste des drivers publiés sur le site npm](https://www.npmjs.com/~watteco)

## Utilisation de l'API codec Watteco
### Utilisation de l'API codec Watteco avec NodeRED
#### Avec NodeRED >`1.3.0`, connecté à internet
[→ English](#with-nodered-130-connected-to-the-internet)

La première étape consiste à configurer un nœud JavaScript pour importer le module nécessaire via npm.  
Vous trouverez la liste des modules [ci-dessus](#npm).  
Pour configurer cela, ajoutez le module dans l'onglet "Setup" du nœud JavaScript.  

![Onglet Setup](/sources_readme/wattecoConfNodeRedFr.png)

Vous pourrez ensuite l'appeler depuis le nœud comme ceci :
`moduleName.driver.decodeUplink(input)` 

avec l'entrée au format :

```javascript
{
    "bytes": [17, 10, 4, 2, 0, 0, 41, 11, 137],  // La trame sous forme de liste d'octets
    "fPort": 125,                                // Le port (Watteco utilise toujours 125)
    "recvTime": "2023-07-19T07:51:31.598957793Z" // La date au format ISO 8601
}
```

Téléchargez cet [exemple NodeRED (exporté en JSON)](/sources_readme/VaqaoDecodingExampleNpmFr.json).  
Il décode une trame batch Vaqa'o encodée en base64.  
Une fois téléchargé, vous pouvez l'importer directement dans NodeRED via le bouton `Importer` du menu de droite.


### Utilisation de l'API codec Watteco avec NodeRED
#### Avec NodeRED <`1.3.0`, ou toute version non connectée à internet
[→ English](#with-nodered-130-or-any-version-not-connected-to-the-internet)

Dans ces anciennes versions de NodeRED, `npm` n'est pas disponible.  
La première étape consiste donc à importer manuellement le codec dans un nœud JavaScript.  
Vous trouverez tous les codecs, classés par capteur, [ici](https://github.com/Watteco/Codec-API-LoRaWAN/tree/main/distrib).  
Choisissez votre capteur, puis copiez le contenu du fichier `main.js` correspondant et collez-le simplement au début de votre nœud JavaScript.  

Vous pourrez ensuite l'appeler depuis le nœud comme ceci :
`driver.decodeUplink(input)`  
avec l'entrée au format :

```javascript
{
    "bytes": [17, 10, 4, 2, 0, 0, 41, 11, 137],  // La trame sous forme de liste d'octets
    "fPort": 125,                                // Le port (Watteco utilise toujours 125)
    "recvTime": "2023-07-19T07:51:31.598957793Z" // La date au format ISO 8601
}
```

Téléchargez cet [exemple NodeRED (exporté en JSON)](/sources_readme/VaqaoDecodingExampleNoNpmFr.json).  
Il décode une trame batch Vaqa'o encodée en base64.  
Une fois téléchargé, vous pouvez l'importer directement dans NodeRED via le bouton `Importer` du menu de droite.

## Utilisation de l'API codec Watteco avec Chirpstack
[→ English](#using-the-watteco-codec-api-with-chirpstack)

### ChirpStack v4 et versions ultérieures

ChirpStack v4 prend en charge l'API de codec TS013 utilisée par les codecs Watteco. Sélectionnez le codec JavaScript dans le profil de l'appareil puis collez l'intégralité du fichier `main.js` correspondant à votre capteur. Il n'est pas nécessaire d'ajouter une fonction `Decode(fPort, bytes)`.

### ChirpStack antérieur à v4

Les instructions ci-dessous concernent uniquement les versions de ChirpStack antérieures à v4.

La première étape consiste à importer manuellement le codec dans votre interface Chirpstack.  
Vous trouverez tous les codecs, classés par capteur, [ici](https://github.com/Watteco/Codec-API-LoRaWAN/tree/main/distrib).  
Choisissez votre capteur, puis copiez le contenu du fichier `main.js` correspondant et collez-le simplement dans la section "Codec" de l'interface Chirpstack.  
 
*Avec nos anciens codecs, vous devrez peut-être remplacer `,exports.driver=driver;` par `;` à la fin de la ligne du codec compressé.*
*Dans les codecs récents (>= v1.1.0), l'exportation est conditionnellement réalisée selon votre environnement JS. Cette modification n'est donc pas nécessaire.*

```javascript
// IMPORTANT : D'abord, collez tout le contenu du fichier main.js ici, au début de votre script
// ... (code du driver compressé issu de main.js) ...

function Decode (fPort, bytes)
{
  var _input = {
    "bytes": bytes,
    "fPort": fPort,
    "recvTime": new Date().toISOString() // L'heure est au format ISO 8601
  }
  return driver.decodeUplink(_input);
}
```
  
Votre installation Chirpstack est maintenant capable de décoder les trames de votre capteur.

