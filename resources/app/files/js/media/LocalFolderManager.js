var LocalFolderManager = {
  arrLocalPictures: [],
  mapLocalFoldersLoaded: {},
  _bIsFirstLocalClick: true,
  _bIncludeSubfolders: false,

  onFolderSelected: function (data) {
    if (!data) {
      return;
    }

    let filelist = data.filelist;

    if (filelist.length <= 1) {
      NotifMessage.displayError("No files in this folder.");
      return;
    }

    if (LocalFolderManager.mapLocalFoldersLoaded[filelist[0]]) {
      NotifMessage.displayError("Folder already added.");
      return;
    }

    let nFolderIndex = LocalFolderManager.arrLocalPictures.length;
    LocalFolderManager.arrLocalPictures[nFolderIndex] = [];

    for (var indexFile = 1; indexFile < filelist.length; ++indexFile) {
      var fileName = filelist[indexFile];

      var arrStrFileName = fileName.split(".");
      var strFileExt = arrStrFileName[arrStrFileName.length - 1].toUpperCase();

      if (
        strFileExt != "JPG" &&
        strFileExt != "JPEG" &&
        strFileExt != "PNG" &&
        strFileExt != "GIF" &&
        strFileExt != "BMP" &&
        strFileExt != "WEBP" &&
        strFileExt != "WEBM" &&
        strFileExt != "MP4"
      ) {
        continue;
      }

      var strFileFullName = "file:///";
      arrStrFileName = fileName.split("\\");
      strFileFullName += arrStrFileName[0];

      for (var indexNamePart = 1; indexNamePart < arrStrFileName.length; ++indexNamePart) {
        strFileFullName += "\\" + encodeURIComponent(arrStrFileName[indexNamePart]);
      }

      LocalFolderManager.arrLocalPictures[nFolderIndex].push(strFileFullName);
    }

    let strFolderName = filelist[0];

    if (strFolderName.length > 33) {
      strFolderName = "..." + strFolderName.slice(strFolderName.length - 30);
    }

    LocalFolderManager.arrLocalPictures.nTotalPics += LocalFolderManager.arrLocalPictures[nFolderIndex].length;

    LocalFolderManager.mapLocalFoldersLoaded[filelist[0]] = {
      strPath: filelist[0],
      bIncludeSubfolders: data.bIncludeSubfolders,
    };

    localStorage.setItem("mapLastUsedLocalPaths", JSON.stringify(LocalFolderManager.mapLocalFoldersLoaded));

    document.getElementById("labelInputFiles").textContent = `Pics: ${LocalFolderManager.arrLocalPictures.nTotalPics}`;

    let divFolder = document.createElement("div");
    divFolder.setAttribute("id", `divSelectedFolder${nFolderIndex}`);
    document.getElementById("divSelectedFolders").appendChild(divFolder);

    let labelFolder = document.createElement("label");
    labelFolder.classList.add("col-sm-4");
    labelFolder.classList.add("control-label");
    divFolder.appendChild(labelFolder);

    let divFolderInfo = document.createElement("div");
    divFolderInfo.classList.add("col-sm-8");
    divFolderInfo.style.setProperty("margin-top", "10px");
    divFolder.appendChild(divFolderInfo);

    let strIconPath = data.bIncludeSubfolders
      ? "files/assets/img/iconFolderSub.png"
      : "files/assets/img/iconFolder.png";

    let imgFolder = document.createElement("img");
    imgFolder.setAttribute("src", strIconPath);
    imgFolder.style.setProperty("vertical-align", "middle");
    imgFolder.style.setProperty("width", "20px");
    imgFolder.style.setProperty("height", "20px");
    divFolderInfo.appendChild(imgFolder);

    let labelFolderInfoText = document.createElement("label");
    labelFolderInfoText.textContent = `${strFolderName} - Pics: ${LocalFolderManager.arrLocalPictures[nFolderIndex].length}`;
    labelFolderInfoText.style.setProperty("margin-left", "10px");
    labelFolderInfoText.style.setProperty("margin-right", "10px");
    divFolderInfo.appendChild(labelFolderInfoText);

    let buttonCancel = document.createElement("input");
    buttonCancel.setAttribute("folderIndex", "" + nFolderIndex);
    buttonCancel.setAttribute("folderPath", filelist[0]);
    buttonCancel.setAttribute("type", "image");
    buttonCancel.setAttribute("src", "files/assets/img/iconCancel.png");
    buttonCancel.style.setProperty("vertical-align", "middle");
    buttonCancel.style.setProperty("margin-top", "0px");
    buttonCancel.style.setProperty("width", "20px");
    buttonCancel.style.setProperty("height", "20px");
    divFolderInfo.appendChild(buttonCancel);

    buttonCancel.addEventListener("click", LocalFolderManager.onFolderCancelClick);
  },

  onFolderClick: function (event) {
    LocalFolderManager._bIncludeSubfolders = document.getElementById("cbIncludeSubfolders").checked;
    electronApi.showDialog(LocalFolderManager._bIncludeSubfolders).then(LocalFolderManager.onFolderSelected);
  },

  onFolderCancelClick: function (event) {
    let strFolderIndex = event.target.getAttribute("folderIndex");
    let strFolderPath = event.target.getAttribute("folderPath");

    document.getElementById(`divSelectedFolder${strFolderIndex}`).remove();

    LocalFolderManager.arrLocalPictures.nTotalPics -= LocalFolderManager.arrLocalPictures[strFolderIndex].length;
    LocalFolderManager.arrLocalPictures[strFolderIndex] = [];

    delete LocalFolderManager.mapLocalFoldersLoaded[strFolderPath];

    localStorage.setItem("mapLastUsedLocalPaths", JSON.stringify(LocalFolderManager.mapLocalFoldersLoaded));

    document.getElementById("labelInputFiles").textContent = `Pics: ${LocalFolderManager.arrLocalPictures.nTotalPics}`;
  },
};

LocalFolderManager.arrLocalPictures.nTotalPics = 0;

// Backward-compat aliases
var arrLocalPictures = LocalFolderManager.arrLocalPictures;
var mapLocalFoldersLoaded = LocalFolderManager.mapLocalFoldersLoaded;
