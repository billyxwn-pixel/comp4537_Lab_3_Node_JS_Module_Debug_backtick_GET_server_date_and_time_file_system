const fs = require('fs');
const path = require('path');

class FileOps {
  constructor(baseDir) {
    // save baseDir to this.baseDir
    this.baseDir = baseDir;
    // (optional) ensure the directory exists (create if missing) using fs.promises.mkdir with recursive: true.
    fs.promises.mkdir(this.baseDir, { recursive: true }).catch(err => {
      console.error(`Error creating directory ${this.baseDir}:`, err);
    });
  }

  // async writeFile(filename, content) -> writes content to a file in baseDir
  // should overwrite the file by default
  async writeFile(filename, content) {
    // validate filename (must be a basename, not contain path separators or traversal)
    if (!filename || path.basename(filename) !== filename) {
      const e = new Error('Invalid filename');
      e.code = 'EINVAL';
      throw e;
    }
    const filePath = path.join(this.baseDir, filename);
    const resolvedPath = path.resolve(filePath);
    const baseResolved = path.resolve(this.baseDir);
    if (!resolvedPath.startsWith(baseResolved)) {
      const e = new Error('Invalid file path');
      e.code = 'EINVAL';
      throw e;
    }
    // use fs.promises.writeFile to write the content to the file with utf-8 encoding
    await fs.promises.writeFile(resolvedPath, content, 'utf-8');
    // on success, return an object or value indicating success, if failure, throw 
    // or reject with an error for the caller to handle
    return { success: true, path: resolvedPath };
  }

  // async appendFile(filename, content) -> optional: append rather than overwrite
  async appendFile(filename, content) {
    // validate filename, build absolute path, check path security same as writeFile
    if (path.basename(filename) !== filename) {
        throw new Error('Invalid filename');
    }
    const filePath = path.join(this.baseDir, filename);
    const resolvedPath = path.resolve(filePath);
    if (!resolvedPath.startsWith(path.resolve(this.baseDir))) {
        throw new Error('Invalid file path');
    }

    // Add a newline before the new content for readability
    await fs.promises.appendFile(resolvedPath, '\n' + content, 'utf-8');
    // return success or throw error
    return { success: true, path: resolvedPath };
  }

  // async readFile(filename) -> reads the file contents as utf-8 and returns the string
  async readFile(filename) {
    // validate filename; disallow path traversal or absolute paths
    if (!filename || path.basename(filename) !== filename) {
      const e = new Error('Invalid filename');
      e.code = 'EINVAL';
      throw e;
    }
    const filePath = path.join(this.baseDir, filename);
    const resolvedPath = path.resolve(filePath);
    const baseResolved = path.resolve(this.baseDir);
    if (!resolvedPath.startsWith(baseResolved)) {
      const e = new Error('Invalid file path');
      e.code = 'EINVAL';
      throw e;
    }
    // use fs.promises.readFile to read the file with utf-8 encoding
    const content = await fs.promises.readFile(resolvedPath, 'utf-8');
    // return the file content string or throw error if reading fails
    return {success: true, path: resolvedPath, content };
  }

  // async exists(filename) -> optional helper to check presence (returns boolean)
  async exists(filename) {
    // validate filename, build absolute path
    if (!filename || path.basename(filename) !== filename) {
      return false;
    }
    const filePath = path.join(this.baseDir, filename);
    const resolvedPath = path.resolve(filePath);
    const baseResolved = path.resolve(this.baseDir);
    if (!resolvedPath.startsWith(baseResolved)) return false;
    try {
      await fs.promises.access(resolvedPath, fs.constants.R_OK);
      return { success: true, path: resolvedPath };
    } catch (err) {
      // return true if exists, false if not
      return { success: false, path: resolvedPath };
    }
  }

}

module.exports = FileOps;
